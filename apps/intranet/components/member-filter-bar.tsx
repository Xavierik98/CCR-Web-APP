import Link from "next/link";
import { CATEGORY_LABELS, MARITAL_LABELS, PROFESSIONAL_LABELS, STATUS_LABELS } from "@/lib/labels";
import { AGE_BANDS, FILTER_KEYS, MISSING, activeFilterCount, filterQuery, type MemberFilters } from "@/lib/member-filters";
import { CHURCH_FUNCTIONS } from "@/lib/members";

export type FilterOptions = {
  nationalities: string[];
  quartiers: string[];
  departments: { id: string; name: string }[];
};

const select =
  "w-full rounded-xl border border-ccr-ink/10 bg-white/80 px-3 py-2 text-sm outline-none backdrop-blur transition-colors focus:border-ccr-gold focus:ring-2 focus:ring-ccr-gold/20";

function Field({ label, name, value, options, empty }: { label: string; name: string; value?: string; options: [string, string][]; empty: string }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ccr-ink/70">{label}</span>
      <select name={name} defaultValue={value ?? ""} className={select}>
        <option value="">{empty}</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

// Libellé d'une valeur connue ; une valeur trafiquée s'affiche telle quelle.
const known = (labels: Record<string, string>, v: string) => (Object.hasOwn(labels, v) ? labels[v] : v);

// Libellé lisible d'un filtre actif (pastille retirable).
export function filterLabel(key: (typeof FILTER_KEYS)[number], value: string, o: FilterOptions) {
  switch (key) {
    case "q":
      return `« ${value} »`;
    case "categorie":
      return value === "aucune" ? "Catégorie à compléter" : known(CATEGORY_LABELS, value);
    case "statut":
      return known(STATUS_LABELS, value);
    case "situation":
      return value === "inconnue" ? "Situation à compléter" : known(MARITAL_LABELS, value);
    case "pro":
      return value === "inconnue" ? "Situation pro. à compléter" : known(PROFESSIONAL_LABELS, value);
    case "age":
      return value === "inconnu" ? "Âge inconnu" : AGE_BANDS.find((b) => b.key === value)?.label ?? value;
    case "nationalite":
      return value === "inconnue" ? "Nationalité inconnue" : value;
    case "quartier":
      return value === "inconnu" ? "Adresse inconnue" : value;
    case "departement":
      return value === "aucun" ? "Sans département" : o.departments.find((d) => d.id === value)?.name ?? "Département";
    case "manque":
      return Object.hasOwn(MISSING, value) ? MISSING[value].label : value;
    default:
      return value;
  }
}

// Barre de recherche et filtres, la même sur la liste des membres et sur les
// statistiques. Les filtres actifs s'affichent en pastilles retirables.
export function MemberFilterBar({ action, filters, options, placeholder = "Nom, téléphone, e-mail, quartier…" }: { action: string; filters: MemberFilters; options: FilterOptions; placeholder?: string }) {
  const active = activeFilterCount(filters);
  const chips = FILTER_KEYS.filter((k) => filters[k]);
  return (
    <div className="mb-6">
      <form action={action} className="glass-card rounded-3xl p-3 md:p-4">
        <div className="flex items-center gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Rechercher</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 z-10 top-1/2 h-4 w-4 -translate-y-1/2 text-ccr-ink/70" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input name="q" type="search" defaultValue={filters.q ?? ""} placeholder={placeholder} className={`${select} rounded-2xl py-2.5 pl-10`} />
          </label>
          <button type="submit" className="flex h-11 shrink-0 items-center rounded-2xl bg-ccr-ink px-3.5 text-sm font-semibold text-ccr-cream transition-transform active:scale-[0.98] sm:px-5">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 sm:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
            <span className="sr-only sm:not-sr-only">Rechercher</span>
          </button>
        </div>
        <details className="group mt-2" open={active > 0}>
          <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full px-2 py-1 text-xs font-bold text-ccr-ink/70 hover:text-ccr-ink [&::-webkit-details-marker]:hidden">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 transition-transform group-open:rotate-90" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="m9 6 6 6-6 6" />
            </svg>
            Filtres détaillés{active ? ` (${active})` : ""}
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            <Field label="Catégorie" name="categorie" value={filters.categorie} empty="Toutes" options={[...Object.entries(CATEGORY_LABELS), ["aucune", "À compléter"]]} />
            <Field label="Statut" name="statut" value={filters.statut} empty="Tous" options={Object.entries(STATUS_LABELS)} />
            <Field label="Situation matrimoniale" name="situation" value={filters.situation} empty="Toutes" options={[...Object.entries(MARITAL_LABELS), ["inconnue", "À compléter"]]} />
            <Field label="Tranche d'âge" name="age" value={filters.age} empty="Tous les âges" options={[...AGE_BANDS.map((b) => [b.key, b.label] as [string, string]), ["inconnu", "Date de naissance inconnue"]]} />
            <Field label="Nationalité" name="nationalite" value={filters.nationalite} empty="Toutes" options={[...options.nationalities.map((n) => [n, n] as [string, string]), ["inconnue", "Non renseignée"]]} />
            <Field label="Adresse (quartier)" name="quartier" value={filters.quartier} empty="Tous" options={[...options.quartiers.map((n) => [n, n] as [string, string]), ["inconnu", "Non renseignée"]]} />
            <Field label="Situation professionnelle" name="pro" value={filters.pro} empty="Toutes" options={[...Object.entries(PROFESSIONAL_LABELS), ["inconnue", "À compléter"]]} />
            <Field label="Département" name="departement" value={filters.departement} empty="Tous" options={[...options.departments.map((d) => [d.id, d.name] as [string, string]), ["aucun", "Sans département"]]} />
            <Field label="Fonction" name="fonction" value={filters.fonction} empty="Toutes" options={CHURCH_FUNCTIONS.map((f) => [f, f])} />
            <Field label="Fiches à compléter" name="manque" value={filters.manque} empty="Toutes les fiches" options={Object.entries(MISSING).map(([k, v]) => [k, v.label])} />
          </div>
        </details>
      </form>
      {chips.length ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {chips.map((k) => (
            <Link
              key={k}
              href={`${action}${filterQuery(filters, { [k]: "", page: "" })}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-ccr-ink px-3 py-1 text-xs font-semibold text-ccr-cream transition-colors hover:bg-ccr-magenta"
              aria-label={`Retirer le filtre ${filterLabel(k, filters[k]!, options)}`}
            >
              {filterLabel(k, filters[k]!, options)}
              <span aria-hidden="true" className="text-ccr-cream/60">
                ×
              </span>
            </Link>
          ))}
          <Link href={action} className="text-xs font-semibold text-ccr-ink/70 hover:text-ccr-magenta">
            Tout effacer
          </Link>
        </div>
      ) : null}
    </div>
  );
}
