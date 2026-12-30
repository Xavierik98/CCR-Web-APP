import { prisma } from "@ccr/database";
import Link from "next/link";
import { MemberFilterBar } from "@/components/member-filter-bar";
import { PageHeader } from "@/components/ui";
import { requireAccess } from "@/lib/auth";
import { filterOptions } from "@/lib/filter-options";
import { CATEGORY_LABELS, MARITAL_LABELS, PROFESSIONAL_LABELS, STATUS_LABELS } from "@/lib/labels";
import { AGE_BANDS, MISSING, ageBandOf, filterQuery, memberWhere, readFilters, type MemberFilters } from "@/lib/member-filters";

export const dynamic = "force-dynamic";

// Statistiques du recensement : chaque chiffre ouvre la liste exacte des
// membres concernés (mêmes filtres que la page Membres).
type Row = { key: string; label: string; count: number; muted?: boolean };

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

function Bars({ title, hint, rows, total, filterKey, filters, limit = 10, keepOrder = false }: { title: string; hint?: string; rows: Row[]; total: number; filterKey: keyof MemberFilters; filters: MemberFilters; limit?: number; keepOrder?: boolean }) {
  const known = rows.filter((r) => !r.muted && r.count > 0);
  const unknown = rows.filter((r) => r.muted && r.count > 0);
  const sorted = keepOrder ? known : [...known].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "fr"));
  // Au-delà de « limit » valeurs, les plus petites sont regroupées.
  const shown = sorted.slice(0, limit);
  const rest = sorted.slice(limit);
  const restCount = rest.reduce((n, r) => n + r.count, 0);
  const max = Math.max(1, ...shown.map((r) => r.count), restCount, ...unknown.map((r) => r.count));
  const line = (r: Row, href: string | null, tone: string) => {
    const body = (
      <>
        <span className="flex items-baseline justify-between gap-3 text-sm">
          <span className={`min-w-0 truncate ${r.muted ? "text-ccr-ink/70" : "font-semibold text-ccr-ink"}`}>{r.label}</span>
          <span className="shrink-0 tabular-nums text-ccr-ink/70">
            <span className="font-bold text-ccr-ink">{r.count}</span>
            <span className="ml-1.5 text-xs text-ccr-ink/70">{pct(r.count, total)} %</span>
          </span>
        </span>
        <span className="mt-1 block h-2 overflow-hidden rounded-full bg-ccr-ink/[0.06]">
          <span className={`block h-full rounded-full ${tone} transition-[width] duration-700`} style={{ width: `${Math.max(2, (r.count / max) * 100)}%` }} />
        </span>
      </>
    );
    return (
      <li key={r.key}>
        {href ? (
          <Link href={href} title={`${plural(r.count, "membre", "membres")} : voir la liste`} className="-mx-2 block rounded-xl px-2 py-1.5 transition-colors hover:bg-ccr-blue/[0.06] focus-visible:bg-ccr-blue/[0.06]">
            {body}
          </Link>
        ) : (
          <div className="py-1.5">{body}</div>
        )}
      </li>
    );
  };
  return (
    <section className="glass-card mb-4 break-inside-avoid rounded-3xl p-4 md:p-5">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      {hint ? <p className="text-xs text-ccr-ink/70">{hint}</p> : null}
      {known.length || unknown.length ? (
        <ul className="mt-3 space-y-0.5">
          {shown.map((r) => line(r, `/membres${filterQuery(filters, { [filterKey]: r.key, page: "" })}`, "bg-ccr-blue"))}
          {rest.length ? line({ key: "autres", label: `${plural(rest.length, "autre valeur", "autres valeurs")}`, count: restCount }, null, "bg-ccr-blue/50") : null}
          {unknown.map((r) => line(r, `/membres${filterQuery(filters, { [filterKey]: r.key, page: "" })}`, "bg-ccr-ink/25"))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-ccr-ink/70">Aucune donnée pour cette sélection.</p>
      )}
    </section>
  );
}

function Tile({ label, value, sub, href, accent }: { label: string; value: string | number; sub?: string; href?: string; accent: string }) {
  const inner = (
    <>
      <span aria-hidden="true" className={`absolute inset-x-5 top-0 h-[3px] rounded-b-full ${accent}`} />
      <p className="text-xs font-bold uppercase tracking-wide text-ccr-ink/70">{label}</p>
      <p className="mt-1 font-display text-3xl font-black tabular-nums text-ccr-ink">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-ccr-ink/70">{sub}</p> : null}
    </>
  );
  const cls = "glass-card lift relative block overflow-hidden rounded-3xl p-4 md:p-5";
  return href ? (
    <Link href={href} className={`${cls} hover:ring-2 hover:ring-ccr-gold/40`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export default async function StatistiquesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAccess("membres");
  const filters = readFilters(await searchParams);
  const where = memberWhere(filters);
  const [options, members] = await Promise.all([
    filterOptions(),
    prisma.member.findMany({
      where,
      select: {
        category: true,
        membershipStatus: true,
        nationality: true,
        maritalStatus: true,
        neighborhood: true,
        birthDate: true,
        professionalStatus: true,
        phone: true,
        guardianPhone: true,
        createdAt: true,
        memberships: { select: { departmentId: true } },
      },
    }),
  ]);
  const total = members.length;
  const count = <T,>(pick: (m: (typeof members)[number]) => T) => {
    const map = new Map<T, number>();
    for (const m of members) map.set(pick(m), (map.get(pick(m)) ?? 0) + 1);
    return map;
  };
  const toRows = <T extends string | null>(map: Map<T, number>, labels: (k: string) => string, unknownKey: string, unknownLabel: string): Row[] =>
    [...map.entries()].map(([k, n]) => (k === null ? { key: unknownKey, label: unknownLabel, count: n, muted: true } : { key: k, label: labels(k), count: n }));

  const adults = members.filter((m) => m.category !== "CHILD");
  const singles = adults.filter((m) => m.maritalStatus === "SINGLE");
  const singleAdults = singles.filter((m) => !["0-11", "12-17"].includes(ageBandOf(m.birthDate)));
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const newThisMonth = members.filter((m) => m.createdAt >= monthStart).length;
  const complete = members.filter((m) => (m.phone || m.guardianPhone) && m.birthDate && m.neighborhood && (m.category === "CHILD" || m.maritalStatus) && m.nationality).length;

  const nationality = toRows(count((m) => m.nationality), (k) => k, "inconnue", "Non renseignée");
  const marital = toRows(
    new Map(
      [...count((m) => (m.category === "CHILD" ? "__enfant" : m.maritalStatus)).entries()].filter(([k]) => k !== "__enfant"),
    ) as Map<string | null, number>,
    (k) => MARITAL_LABELS[k as keyof typeof MARITAL_LABELS] ?? k,
    "inconnue",
    "À compléter",
  );
  const quartier = toRows(count((m) => m.neighborhood), (k) => k, "inconnu", "Non renseignée");
  const pro = toRows(
    new Map([...count((m) => (m.category === "CHILD" ? "__enfant" : m.professionalStatus)).entries()].filter(([k]) => k !== "__enfant")) as Map<string | null, number>,
    (k) => PROFESSIONAL_LABELS[k as keyof typeof PROFESSIONAL_LABELS] ?? k,
    "inconnue",
    "À compléter",
  );
  const ageMap = count((m) => ageBandOf(m.birthDate));
  const age: Row[] = [
    ...AGE_BANDS.map((b) => ({ key: b.key, label: b.label, count: ageMap.get(b.key) ?? 0 })),
    { key: "inconnu", label: "Date de naissance inconnue", count: ageMap.get("inconnu") ?? 0, muted: true },
  ];
  const category = toRows(count((m) => m.category), (k) => CATEGORY_LABELS[k as keyof typeof CATEGORY_LABELS] ?? k, "aucune", "À compléter");
  const status = toRows(count((m) => m.membershipStatus), (k) => STATUS_LABELS[k as keyof typeof STATUS_LABELS] ?? k, "", "");
  const deptCount = new Map<string, number>();
  let noDept = 0;
  for (const m of members) {
    if (!m.memberships.length) noDept++;
    for (const d of new Set(m.memberships.map((x) => x.departmentId))) deptCount.set(d, (deptCount.get(d) ?? 0) + 1);
  }
  const departments: Row[] = [
    ...options.departments.map((d) => ({ key: d.id, label: d.name, count: deptCount.get(d.id) ?? 0 })),
    { key: "aucun", label: "Sans département", count: noDept, muted: true },
  ];
  // Célibataires par tranche d'âge (adultes et jeunes), pour la pastorale.
  const singleAge = count((m) => (m.category !== "CHILD" && m.maritalStatus === "SINGLE" ? ageBandOf(m.birthDate) : null));
  const singleRows: Row[] = [
    ...AGE_BANDS.filter((b) => b.min >= 12).map((b) => ({ key: b.key, label: b.label, count: singleAge.get(b.key) ?? 0 })),
    { key: "inconnu", label: "Âge inconnu", count: singleAge.get("inconnu") ?? 0, muted: true },
  ];
  const singleFilters: MemberFilters = { ...filters, situation: "SINGLE" };
  const missing = Object.entries(MISSING).map(([k, v]) => ({ key: k, label: v.label }));
  const missingCounts = await Promise.all(missing.map((m) => prisma.member.count({ where: { AND: [where, MISSING[m.key].where] } })));

  return (
    <>
      <PageHeader title="Statistiques" subtitle="Ce que disent les fiches recueillies. Touchez un chiffre pour ouvrir la liste des personnes." />
      <MemberFilterBar action="/statistiques" filters={filters} options={options} placeholder="Affiner : nom, quartier, téléphone…" />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5 [&>*:first-child]:col-span-2 lg:[&>*:first-child]:col-span-1">
        <Tile label="Personnes" value={total} sub="dans cette sélection" href={`/membres${filterQuery(filters)}`} accent="bg-ccr-spectrum" />
        <Tile label="Actives" value={members.filter((m) => m.membershipStatus === "ACTIVE").length} sub={`${pct(members.filter((m) => m.membershipStatus === "ACTIVE").length, total)} % du total`} href={`/membres${filterQuery(filters, { statut: "ACTIVE" })}`} accent="bg-ccr-blue" />
        <Tile label="Célibataires" value={singles.length} sub={`dont ${singleAdults.length} de 18 ans et plus`} href={`/membres${filterQuery(singleFilters)}`} accent="bg-ccr-magenta" />
        <Tile label="Nouveaux ce mois" value={newThisMonth} sub="fiches créées depuis le 1er" accent="bg-ccr-orange" />
        <Tile label="Fiches complètes" value={`${pct(complete, total)} %`} sub={plural(total - complete, "fiche à compléter", "fiches à compléter")} accent="bg-ccr-gold" />
      </div>

      <div className="gap-4 lg:columns-2 xl:columns-3">
        <Bars title="Nationalités" hint="Déclarées dans « Ma fiche » ou la fiche membre." rows={nationality} total={total} filterKey="nationalite" filters={filters} limit={12} />
        <Bars title="Situation matrimoniale" hint="Adultes et adolescents (enfants exclus)." rows={marital} total={adults.length} filterKey="situation" filters={filters} />
        <Bars title="Célibataires par âge" hint="Pour les rencontres de jeunes et de célibataires." rows={singleRows} total={singles.length} filterKey="age" filters={singleFilters} keepOrder />
        <Bars title="Tranches d'âge" rows={age} total={total} filterKey="age" filters={filters} keepOrder />
        <Bars title="Adresse (quartier)" rows={quartier} total={total} filterKey="quartier" filters={filters} limit={12} />
        <Bars title="Situation professionnelle" hint="Adultes et adolescents." rows={pro} total={adults.length} filterKey="pro" filters={filters} />
        <Bars title="Départements" hint="Une personne peut servir dans plusieurs départements." rows={departments} total={total} filterKey="departement" filters={filters} limit={20} />
        <Bars title="Catégories" rows={category} total={total} filterKey="categorie" filters={filters} />
        <Bars title="Statut" rows={status} total={total} filterKey="statut" filters={filters} />
      </div>

      <section className="glass-card rounded-3xl p-4 md:p-5">
        <h2 className="font-display text-lg font-bold">Fiches à compléter</h2>
        <p className="text-xs text-ccr-ink/70">Les informations qui manquent le plus. Chaque ligne ouvre la liste à compléter.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {missing.map((m, i) => (
            <li key={m.key}>
              <Link href={`/membres${filterQuery(filters, { manque: m.key, page: "" })}`} className="flex items-center justify-between gap-3 rounded-2xl bg-white/60 px-3.5 py-2.5 text-sm ring-1 ring-ccr-ink/5 transition-colors hover:bg-white hover:ring-ccr-gold/40">
                <span className="text-ccr-ink/75">{m.label}</span>
                <span className="font-display text-lg font-black tabular-nums">{missingCounts[i]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
