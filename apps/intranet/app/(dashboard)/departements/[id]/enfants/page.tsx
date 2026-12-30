import { prisma } from "@ccr/database";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button, Card, Field, Input, Notice, PageHeader, Select } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { canEditChildren, ecodimDepartment } from "@/lib/children";
import { fullName, toDateInput } from "@/lib/labels";
import { saveChild } from "./actions";

export const dynamic = "force-dynamic";

const ERREURS: Record<string, string> = {
  connu: "Cet enfant est déjà inscrit : sa fiche figure dans la liste, aucune seconde fiche n'a été créée.",
  nom: "Le prénom (et le nom s'il est rempli) doit contenir au moins 2 lettres, sans chiffres.",
  telephone: "Le téléphone du parent n'est pas valide. Exemple : 06 12 34 56 78.",
  parent: "Le parent choisi n'existe pas.",
  enfant: "Cet enfant n'est pas inscrit à l'Écodim.",
};

// Les enfants de l'Écodim : noms, âge et parent responsable, tenus par la
// responsable de l'Écodim.
export default async function EnfantsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ enregistre?: string; erreur?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const { enregistre, erreur } = await searchParams;
  const ecodim = await ecodimDepartment();
  if (!ecodim || ecodim.id !== id) notFound();
  if (!(await canEditChildren(user))) redirect(`/departements/${id}`);
  const [children, adults] = await Promise.all([
    prisma.member.findMany({
      where: { category: "CHILD", membershipStatus: "ACTIVE", memberships: { some: { departmentId: id } } },
      orderBy: [{ firstName: "asc" }],
      include: { guardian: { select: { id: true, firstName: true, lastName: true, phone: true } } },
    }),
    prisma.member.findMany({ where: { OR: [{ category: null }, { category: { not: "CHILD" } }], membershipStatus: "ACTIVE" }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], select: { id: true, firstName: true, lastName: true } }),
  ]);
  const parentOptions = adults.map((a) => [a.id, fullName(a)]);
  const age = (d: Date | null) => (d ? Math.floor((Date.now() - d.getTime()) / 31557600000) : null);

  return (
    <>
      <PageHeader title="Enfants de l'Écodim" subtitle={`${children.length} enfant(s). Corrigez les noms, la date de naissance et le parent à joindre. Les présences se pointent dans « Présences ».`} back={{ href: `/departements/${id}`, label: ecodim.name }} action={<Link href="/presences" className="rounded-full bg-ccr-ink px-5 py-2.5 text-sm font-semibold text-ccr-cream hover:bg-ccr-ink/85">Pointer les présences</Link>} />
      {enregistre ? <Notice>Enregistré.</Notice> : null}
      {erreur && ERREURS[erreur] ? <Notice tone="magenta">{ERREURS[erreur]}</Notice> : null}

      <Card className="mb-6">
        <h2 className="font-display text-lg font-bold">Ajouter un enfant</h2>
        <ChildForm departmentId={id} parentOptions={parentOptions} />
      </Card>

      <div className="space-y-3">
        {children.map((c) => (
          <details key={c.id} className="group rounded-3xl border border-ccr-ink/5 bg-white px-5 py-4 shadow-sm">
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{fullName(c)}</span>
                <span className="block text-xs text-ccr-ink/70">
                  {age(c.birthDate) !== null ? `${age(c.birthDate)} ans · ` : "Âge inconnu · "}
                  {c.guardian ? `Parent : ${fullName(c.guardian)}` : c.guardianName ? `Parent : ${c.guardianName}` : "Parent à renseigner"}
                </span>
              </span>
              <span className="text-xs font-semibold text-ccr-blue group-open:hidden">Modifier</span>
            </summary>
            <ChildForm departmentId={id} parentOptions={parentOptions} child={c} />
          </details>
        ))}
      </div>
    </>
  );
}

function ChildForm({ departmentId, parentOptions, child }: { departmentId: string; parentOptions: string[][]; child?: { id: string; firstName: string; lastName: string; birthDate: Date | null; guardianId: string | null; guardianName: string | null; guardianPhone: string | null } }) {
  return (
    <form action={saveChild} className="mt-4 grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="departmentId" value={departmentId} />
      {child ? <input type="hidden" name="id" value={child.id} /> : null}
      <Field label="Prénom *"><Input name="firstName" required defaultValue={child?.firstName ?? ""} /></Field>
      <Field label="NOM"><Input name="lastName" defaultValue={child?.lastName ?? ""} /></Field>
      <Field label="Date de naissance"><Input name="birthDate" type="date" defaultValue={toDateInput(child?.birthDate ?? null)} /></Field>
      <Field label="Parent membre de la communauté"><Select name="guardianId" defaultValue={child?.guardianId ?? ""} empty="Aucun / pas membre" options={parentOptions} /></Field>
      <Field label="Ou nom du parent"><Input name="guardianName" defaultValue={child?.guardianName ?? ""} placeholder="Prénom et NOM" /></Field>
      <Field label="Téléphone du parent"><Input name="guardianPhone" type="tel" defaultValue={child?.guardianPhone ?? ""} placeholder="06 12 34 56 78" /></Field>
      <div className="sm:col-span-2"><Button type="submit">{child ? "Enregistrer" : "Ajouter l'enfant"}</Button></div>
    </form>
  );
}
