import { prisma, type MemberCategory, type MembershipStatus } from "@ccr/database";
import Link from "next/link";
import { MemberFilterBar } from "@/components/member-filter-bar";
import { Badge, ButtonLink, Notice, PageHeader, Table } from "@/components/ui";
import { filterOptions } from "@/lib/filter-options";
import { filterQuery, memberWhere, readFilters, readPage } from "@/lib/member-filters";
import { canEdit, requireAccess } from "@/lib/auth";
import { CATEGORY_LABELS, STATUS_LABELS, fullName, statusLabel } from "@/lib/labels";

// Module Membres (section 3). Champs sensibles (titre de séjour) exclus de
// cette liste : ils vivent dans le module Accompagnement social.
const PAGE_SIZE = 50;

export default async function MembresPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireAccess("membres");
  const editable = canEdit(user.role, "membres");
  const params = await searchParams;
  const filters = readFilters(params);
  const page = readPage(params.page);
  const where = memberWhere(filters);
  const options = await filterOptions();

  const [total, membres, repartition] = await Promise.all([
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
    prisma.member.groupBy({ by: ["category", "membershipStatus"], _count: true }),
  ]);
  const effectif = (category: MemberCategory, status: MembershipStatus) =>
    repartition.find((r) => r.category === category && r.membershipStatus === status)?._count ?? 0;
  const SYNTHESE: { key: MemberCategory; label: string; text: string; ring: string }[] = [
    { key: "WOMAN", label: "Femmes", text: "text-ccr-magenta", ring: "border-ccr-magenta/25" },
    { key: "MAN", label: "Hommes", text: "text-ccr-blue", ring: "border-ccr-blue/25" },
    { key: "CHILD", label: "Enfants", text: "text-ccr-gold-deep", ring: "border-ccr-gold/40" },
  ];
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (p: number) => `/membres${filterQuery(filters, { page: String(p) })}`;

  return (
    <>

      <PageHeader
        title="Membres"
        subtitle={`${total} fiche${total > 1 ? "s" : ""}`}
        action={
          editable ? (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&>a]:justify-center [&>a]:text-center [&>a:last-child]:col-span-2">
              <ButtonLink href="/membres/qualite" variant="secondary">Doublons</ButtonLink>
              <ButtonLink href="/membres/mise-a-jour" variant="secondary">Mises à jour</ButtonLink>
              <ButtonLink href="/membres/nouveau">Ajouter un membre</ButtonLink>
            </div>
          ) : undefined
        }
      />
      {params.supprime ? <Notice>Fiche supprimée.</Notice> : null}

      {/* Effectifs par catégorie : actifs et inactifs (cliquables pour filtrer). */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {SYNTHESE.map((c) => (
          <div key={c.key} className={`glass-card lift rounded-3xl border p-4 ${c.ring}`}>
            <p className={`text-sm font-semibold ${c.text}`}>{c.label}</p>
            <div className="mt-1 flex items-baseline gap-4">
              <Link href={`/membres?categorie=${c.key}&statut=ACTIVE`} className="hover:underline">
                <span className={`font-display text-3xl font-black ${c.text}`}>{effectif(c.key, "ACTIVE")}</span>{" "}
                <span className="text-xs text-ccr-ink/70">{c.key === "WOMAN" ? "actives" : "actifs"}</span>
              </Link>
              <Link href={`/membres?categorie=${c.key}&statut=INACTIVE`} className="hover:underline">
                <span className="font-display text-xl font-bold text-ccr-ink/70">{effectif(c.key, "INACTIVE")}</span>{" "}
                <span className="text-xs text-ccr-ink/70">{c.key === "WOMAN" ? "inactives" : "inactifs"}</span>
              </Link>
              <Link href={`/membres?categorie=${c.key}&statut=DEPARTED`} className="hover:underline">
                <span className="font-display text-xl font-bold text-ccr-ink/65">{effectif(c.key, "DEPARTED")}</span>{" "}
                <span className="text-xs text-ccr-ink/65">{c.key === "WOMAN" ? "parties" : "partis"}</span>
              </Link>
            </div>
          </div>
        ))}
      </div>

      <MemberFilterBar action="/membres" filters={filters} options={options} />
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-ccr-ink/70">
          <span className="font-bold text-ccr-ink">{total}</span> résultat{total > 1 ? "s" : ""}
        </p>
        <Link href={`/statistiques${filterQuery(filters)}`} className="font-semibold text-ccr-blue hover:text-ccr-magenta">
          Voir les statistiques de cette sélection &rarr;
        </Link>
      </div>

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
                {statusLabel(m.membershipStatus, m.category)}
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
          <span className="text-ccr-ink/70">Page {page} sur {pages}</span>
          {page < pages ? <Link href={link(page + 1)} className="font-semibold hover:text-ccr-magenta">Suivant &rarr;</Link> : null}
        </div>
      ) : null}
    </>
  );
}
