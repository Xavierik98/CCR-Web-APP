import { prisma, type MemberCategory, type MembershipStatus, type Prisma } from "@ccr/database";
import Link from "next/link";
import { Badge, ButtonLink, Notice, PageHeader, Select, Table } from "@/components/ui";
import { canEdit, requireAccess } from "@/lib/auth";
import { CHURCH_FUNCTIONS } from "@/lib/members";
import { CATEGORY_LABELS, STATUS_LABELS, fullName } from "@/lib/labels";

// Module Membres (section 3). Champs sensibles (titre de séjour) exclus de
// cette liste : ils vivent dans le module Accompagnement social.
const PAGE_SIZE = 50;

export default async function MembresPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categorie?: string; statut?: string; fonction?: string; page?: string; supprime?: string }>;
}) {
  const user = await requireAccess("membres");
  const editable = canEdit(user.role, "membres");
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const page = Math.max(1, Number(params.page) || 1);

  const where: Prisma.MemberWhereInput = {
    ...(q
      ? {
          OR: [
            { firstName: { contains: q, mode: "insensitive" } },
            { title: { contains: q, mode: "insensitive" } },
            { lastName: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
          ],
        }
      : {}),
    ...(params.categorie === "aucune"
      ? { category: null }
      : params.categorie
        ? { category: params.categorie as MemberCategory }
        : {}),
    ...(params.statut ? { membershipStatus: params.statut as MembershipStatus } : {}),
    ...(params.fonction ? { functions: { has: params.fonction } } : {}),
  };

  const [total, membres] = await Promise.all([
    prisma.member.count({ where }),
    prisma.member.findMany({
      where,
      orderBy: [{ firstName: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        memberships: { include: { department: true } },
        _count: { select: { attendances: true } },
      },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (p: number) =>
    `/membres?${new URLSearchParams({ ...(q && { q }), ...(params.categorie && { categorie: params.categorie }), ...(params.statut && { statut: params.statut }), ...(params.fonction && { fonction: params.fonction }), page: String(p) })}`;

  return (
    <>
      <style>{`
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient {
          animation: gradientShift 8s ease infinite;
          background-size: 200% 200%;
        }
      `}</style>

      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-ccr-gold via-[#f5a623] via-ccr-blue to-ccr-gold/80 animate-gradient" />
        <div className="absolute -top-96 right-1/3 h-96 w-96 rounded-full bg-ccr-gold opacity-70 blur-3xl mix-blend-multiply" />
        <div className="absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-ccr-blue opacity-60 blur-3xl mix-blend-screen" />
      </div>

      <PageHeader
        title="Membres"
        subtitle={`${total} fiche${total > 1 ? "s" : ""}`}
        action={editable ? <ButtonLink href="/membres/nouveau">Ajouter un membre</ButtonLink> : undefined}
      />
      {params.supprime ? <Notice>Fiche supprimée.</Notice> : null}

      <form className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_180px_160px_200px_auto]">
        <input
          name="q"
          defaultValue={q}
          placeholder="Rechercher un nom ou un téléphone"
          className="rounded-lg border border-ccr-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-ccr-gold"
        />
        <Select
          name="categorie"
          defaultValue={params.categorie ?? ""}
          empty="Toutes les catégories"
          options={{ ...CATEGORY_LABELS, aucune: "À compléter" }}
        />
        <Select name="statut" defaultValue={params.statut ?? ""} empty="Tous les statuts" options={STATUS_LABELS} />
        <Select name="fonction" defaultValue={params.fonction ?? ""} empty="Toutes les fonctions" options={CHURCH_FUNCTIONS.map((f) => [f, f])} />
        <button type="submit" className="rounded-full bg-ccr-ink px-5 py-2 text-sm font-semibold text-ccr-cream">
          Filtrer
        </button>
      </form>

      <Table head={["Nom", "Catégorie", "Téléphone", "Statut", "Fonctions et départements", "Présences"]}>
        {membres.map((m) => (
          <tr key={m.id} className="hover:bg-ccr-gold/5">
            <td className="px-4 py-3">
              <Link href={`/membres/${m.id}`} className="font-semibold hover:text-ccr-magenta">
                {fullName(m)}
              </Link>
            </td>
            <td className="px-4 py-3">
              {m.category ? CATEGORY_LABELS[m.category] : <Badge tone="magenta">À compléter</Badge>}
            </td>
            <td className="px-4 py-3 text-ccr-ink/70">{m.phone}</td>
            <td className="px-4 py-3">
              <Badge tone={m.membershipStatus === "ACTIVE" ? "gold" : m.membershipStatus === "DEPARTED" ? "magenta" : "neutral"}>
                {STATUS_LABELS[m.membershipStatus]}
              </Badge>
            </td>
            <td className="px-4 py-3 text-ccr-ink/70">
              {m.functions.length > 0 ? (
                <span className="mb-1 flex flex-wrap gap-1">
                  {m.functions.map((f) => (
                    <Badge key={f} tone="blue">{f}</Badge>
                  ))}
                </span>
              ) : null}
              {m.memberships.map((d) => d.department.name).join(", ")}
            </td>
            <td className="px-4 py-3 text-ccr-ink/70">{m._count.attendances}</td>
          </tr>
        ))}
      </Table>

      {pages > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-4 text-sm">
          {page > 1 ? <Link href={link(page - 1)} className="font-semibold hover:text-ccr-magenta">&larr; Précédent</Link> : null}
          <span className="text-ccr-ink/50">Page {page} sur {pages}</span>
          {page < pages ? <Link href={link(page + 1)} className="font-semibold hover:text-ccr-magenta">Suivant &rarr;</Link> : null}
        </div>
      ) : null}
    </>
  );
}
