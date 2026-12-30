import { prisma } from "@ccr/database";
import { canEdit, canView, getVerifiedUser } from "@/lib/auth";
import { birthdayNames, todaysBirthdays } from "@/lib/birthdays";
import { joinRequests, ledDepartments } from "@/lib/join-requests";
import { casablancaNow, casablancaToUtc } from "@/lib/programme";

export const dynamic = "force-dynamic";

export type LiveItem = { id: string; title: string; body: string; href: string; at: string };

const DAYS = 7;

// Ce qui attend la personne connectée, selon son rôle : appelé toutes les
// quelques secondes par l'intranet ouvert pour sonner à chaque nouveauté.
// N'entretient pas la session (voir middleware) : seule une vraie action
// de la personne compte comme activité.
export async function GET() {
  const user = await getVerifiedUser();
  if (!user) return Response.json({ items: [] }, { status: 401 });
  const since = new Date(Date.now() - DAYS * 86400000);
  const take = 20;
  const led = await ledDepartments(user);
  const [demandes, messages, fiches, soutiens, besoins, taches, anniversaires] = await Promise.all([
    joinRequests(led.map((d) => d.name), since),
    canView(user.role, "messages")
      ? prisma.contactMessage.findMany({ where: { status: "NEW", createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, take, select: { id: true, kind: true, firstName: true, lastName: true, subject: true, createdAt: true } })
      : [],
    canView(user.role, "fiches")
      ? prisma.memberSubmission.findMany({ where: { status: "PENDING", createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, take, select: { id: true, firstName: true, lastName: true, createdAt: true } })
      : [],
    canView(user.role, "social")
      ? prisma.supportRequest.findMany({ where: { status: "NEW", createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, take, select: { id: true, firstName: true, lastName: true, createdAt: true } })
      : [],
    canEdit(user.role, "besoins")
      ? prisma.needsStatement.findMany({ where: { status: "SUBMITTED", createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, take, select: { id: true, title: true, createdAt: true, department: { select: { name: true } } } })
      : [],
    prisma.task.findMany({ where: { assigneeId: user.id, doneAt: null, createdAt: { gte: since } }, orderBy: { createdAt: "desc" }, take, select: { id: true, title: true, createdAt: true } }),
    todaysBirthdays().catch(() => []),
  ]);
  // Anniversaires du jour : une seule alerte par jour, pour tout le monde.
  const day = casablancaNow().toISOString().slice(0, 10);

  const items: LiveItem[] = [
    ...demandes.map((m) => ({
      id: `message:${m.id}`,
      title: `${m.firstName} veut rejoindre ${m.department}`,
      body: "Sa demande vous attend sur votre tableau de bord.",
      href: "/tableau-de-bord#demandes",
      at: m.createdAt.toISOString(),
    })),
    ...messages.filter((m) => !demandes.some((d) => d.id === m.id)).map((m) => ({
      id: `message:${m.id}`,
      title: m.kind === "BESOIN" ? "Nouvelle demande sur le site" : "Nouveau message du site",
      body: `${m.firstName} ${m.lastName}${m.subject ? ` : ${m.subject}` : ""}`,
      href: "/messages",
      at: m.createdAt.toISOString(),
    })),
    ...fiches.map((f) => ({ id: `fiche:${f.id}`, title: "Nouvelle fiche à valider", body: `${f.firstName} ${f.lastName}`, href: `/fiches/${f.id}`, at: f.createdAt.toISOString() })),
    ...soutiens.map((s) => ({ id: `soutien:${s.id}`, title: "Nouvelle demande de soutien", body: `${s.firstName} ${s.lastName}`, href: `/accompagnement-social/demandes/${s.id}`, at: s.createdAt.toISOString() })),
    ...besoins.map((b) => ({ id: `besoin:${b.id}`, title: "État de besoin à valider", body: `${b.department.name} : ${b.title}`, href: `/besoins/${b.id}`, at: b.createdAt.toISOString() })),
    ...taches.map((t) => ({ id: `tache:${t.id}`, title: "Nouvelle tâche pour vous", body: t.title, href: "/mes-taches", at: t.createdAt.toISOString() })),
    ...(anniversaires.length
      ? [
          {
            id: `anniversaires:${day}`,
            title: anniversaires.length > 1 ? `${anniversaires.length} anniversaires aujourd'hui` : "Anniversaire aujourd'hui",
            body: `${birthdayNames(anniversaires).join(", ")} : on fête !`,
            href: "/anniversaires",
            at: casablancaToUtc(day, "00:00").toISOString(),
          },
        ]
      : []),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
