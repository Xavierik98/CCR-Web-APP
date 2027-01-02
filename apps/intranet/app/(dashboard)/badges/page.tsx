import { prisma } from "@ccr/database";
import Link from "next/link";
import { PhotoQuick } from "@/components/photo-quick";
import { Card, PageHeader } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth";
import { badgeCode, badgeTheme, myMemberships } from "@/lib/badges";
import { NOT_CHILD } from "@/lib/follow-up";
import { fullName } from "@/lib/labels";
import { LEAD_ROLE } from "@/lib/posts";
import { setMemberPhoto } from "./actions";

export const dynamic = "force-dynamic";

const printIcon = <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2M7 14h10v7H7z" /></svg>;

// Une seule page « Badges », la même règle pour tous :
// - en haut, mon badge (un par département où je sers) ;
// - dessous, les badges des départements que je gère : le mien pour un
//   responsable, tous pour la direction et le super administrateur.
// Chaque badge s'ouvre sur sa page, où on l'imprime ou le télécharge seul.
export default async function BadgesPage() {
  const user = await requireUser();
  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { memberId: true } });
  const seesAll = canEdit(user.role, "departements");
  const mine = await prisma.departmentMembership.findMany({
    where: { id: { in: (await myMemberships(user.id)).map((m) => m.id) } },
    include: { department: { select: { name: true } }, member: { select: { firstName: true, lastName: true, photoUrl: true } } },
    orderBy: { department: { name: "asc" } },
  });
  const led = seesAll
    ? undefined
    : account?.memberId
      ? (await prisma.departmentMembership.findMany({ where: { memberId: account.memberId, ...LEAD_ROLE }, select: { departmentId: true } })).map((r) => r.departmentId)
      : [];
  const departments = await prisma.department.findMany({
    where: led === undefined ? {} : { id: { in: led } },
    orderBy: { name: "asc" },
    include: {
      memberships: {
        where: { member: { membershipStatus: "ACTIVE", ...NOT_CHILD } },
        include: { member: { select: { firstName: true, lastName: true, photoUrl: true } } },
        orderBy: { member: { firstName: "asc" } },
      },
    },
  });
  const me = mine[0]?.member;
  // Les départements sans personne n'encombrent pas la liste.
  const withPeople = departments.filter((d) => d.memberships.length > 0);

  return (
    <>
      <PageHeader title="Badges" subtitle={departments.length ? "Votre badge, puis ceux des départements dont vous avez la charge. Touchez un badge pour l'ouvrir, l'imprimer ou le télécharger." : "Votre badge officiel. Touchez-le pour l'ouvrir, l'imprimer ou le télécharger."} />

      <section className="mb-10">
        <h2 className="mb-3 font-display text-xl font-bold">Mon badge</h2>
        {mine.length && me ? (
          <Card className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
            <PhotoQuick size="lg" photoUrl={me.photoUrl} initials={`${me.firstName[0] ?? ""}${me.lastName[0] ?? ""}`.toUpperCase()} save={setMemberPhoto.bind(null, mine[0]!.memberId)} />
            <ul className="flex min-w-0 flex-col gap-2">
              {mine.map((m) => {
                const t = badgeTheme(m.department.name);
                return (
                  <li key={m.id}>
                    <Link href={`/badges/${m.id}`} className="flex items-center gap-3 rounded-2xl border border-ccr-ink/10 bg-white px-4 py-3 hover:border-ccr-gold">
                      <span className="h-9 w-9 shrink-0 rounded-xl" style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{m.department.name}</span>
                        <span className="block text-xs text-ccr-ink/70">{m.role ?? "Membre"}{m.badgeNumber ? ` · ${badgeCode(t, m.badgeNumber)}` : ""}</span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold text-ccr-blue">Ouvrir</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        ) : (
          <Card><p className="text-sm text-ccr-ink/70">{account?.memberId ? "Vous n'êtes encore inscrit(e) dans aucun département : le badge est remis aux membres d'un département. Parlez-en au responsable du département où vous servez." : "Votre compte n'est relié à aucune fiche membre : demandez à l'administration de le relier pour obtenir votre badge."}</p></Card>
        )}
      </section>

      {withPeople.length ? (
        <section>
          <h2 className="mb-1 font-display text-xl font-bold">{seesAll ? "Tous les départements" : withPeople.length > 1 ? "Mes départements" : `Mon département : ${withPeople[0]!.name}`}</h2>
          <p className="mb-4 text-sm text-ccr-ink/70">Touchez le rond à gauche d&rsquo;un nom pour ajouter sa photo (le « + » orange signale une photo manquante). Le bouton à droite imprime ce seul badge.</p>
          <div className="space-y-6">
            {withPeople.map((d) => {
              const t = badgeTheme(d.name);
              return (
                <Card key={d.id}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="h-8 w-8 rounded-xl" style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }} />
                      <div>
                        <h3 className="font-display text-lg font-bold">{d.name}</h3>
                        <p className="text-xs text-ccr-ink/70">{d.memberships.length} badge(s) · code CCR-{t.code}{t.protocol ? " · QR code de présence au verso" : ""}</p>
                      </div>
                    </div>
                    {d.memberships.length ? (
                      <Link href={`/badges/departement/${d.id}`} className="rounded-full bg-ccr-ink px-4 py-2 text-sm font-semibold text-ccr-cream hover:bg-ccr-ink/85">Imprimer tous les badges</Link>
                    ) : null}
                  </div>
                  {d.memberships.length ? (
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {d.memberships.map((m) => (
                        <li key={m.id} className="flex items-center gap-1.5">
                          <PhotoQuick photoUrl={m.member.photoUrl} initials={(m.member.firstName[0] ?? "") + (m.member.lastName[0] ?? "")} gradient={`linear-gradient(135deg, ${t.from}, ${t.to})`} save={setMemberPhoto.bind(null, m.memberId)} />
                          <Link href={`/badges/${m.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-ccr-ink/10 bg-white px-3 py-2.5 hover:border-ccr-gold">
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold">{fullName(m.member)}</span>
                              <span className="block text-xs text-ccr-ink/70">{m.role ?? "Membre"}{m.badgeNumber ? ` · ${badgeCode(t, m.badgeNumber)}` : ""}</span>
                            </span>
                          </Link>
                          <Link href={`/badges/${m.id}?imprimer=1`} title={`Imprimer le badge de ${fullName(m.member)}`} aria-label={`Imprimer le badge de ${fullName(m.member)}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-ccr-ink/10 bg-white text-ccr-ink/70 hover:border-ccr-gold hover:text-ccr-ink">
                            {printIcon}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-ccr-ink/70">Personne dans ce département pour l&rsquo;instant.</p>
                  )}
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}
    </>
  );
}
