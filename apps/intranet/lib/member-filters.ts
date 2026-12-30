import type { MaritalStatus, MemberCategory, MembershipStatus, Prisma, ProfessionalStatus } from "@ccr/database";
import { CATEGORY_LABELS, MARITAL_LABELS, PROFESSIONAL_LABELS, STATUS_LABELS } from "./labels";

// Filtres communs à la liste des membres et aux statistiques : une même
// adresse (/membres?nationalite=…&situation=SINGLE) ouvre la liste exacte
// derrière chaque chiffre.
export type MemberFilters = {
  q?: string;
  categorie?: string;
  statut?: string;
  fonction?: string;
  nationalite?: string;
  situation?: string;
  quartier?: string;
  age?: string;
  pro?: string;
  departement?: string;
  manque?: string;
};

export const FILTER_KEYS = ["q", "categorie", "statut", "fonction", "nationalite", "situation", "quartier", "age", "pro", "departement", "manque"] as const;

// Tranches d'âge (années révolues au jour de la consultation).
export const AGE_BANDS: { key: string; label: string; min: number; max: number | null }[] = [
  { key: "0-11", label: "0 à 11 ans", min: 0, max: 11 },
  { key: "12-17", label: "12 à 17 ans", min: 12, max: 17 },
  { key: "18-25", label: "18 à 25 ans", min: 18, max: 25 },
  { key: "26-35", label: "26 à 35 ans", min: 26, max: 35 },
  { key: "36-50", label: "36 à 50 ans", min: 36, max: 50 },
  { key: "51-65", label: "51 à 65 ans", min: 51, max: 65 },
  { key: "66+", label: "66 ans et plus", min: 66, max: null },
];

// Tout le monde sauf les enfants, y compris les fiches sans catégorie (en SQL,
// « différent de Enfant » écarterait les catégories vides).
const NOT_CHILD: Prisma.MemberWhereInput = { OR: [{ category: null }, { category: { not: "CHILD" } }] };

// Informations manquantes, pour compléter les fiches.
export const MISSING: Record<string, { label: string; where: Prisma.MemberWhereInput }> = {
  telephone: { label: "Sans téléphone", where: { phone: null, guardianPhone: null } },
  naissance: { label: "Sans date de naissance", where: { birthDate: null } },
  nationalite: { label: "Sans nationalité", where: { nationality: null } },
  situation: { label: "Situation matrimoniale à compléter", where: { maritalStatus: null, AND: [NOT_CHILD] } },
  adresse: { label: "Sans adresse", where: { neighborhood: null } },
  departement: { label: "Sans département", where: { memberships: { none: {} } } },
  categorie: { label: "Catégorie à compléter", where: { category: null } },
};

function yearsAgo(years: number, now: Date) {
  return new Date(Date.UTC(now.getUTCFullYear() - years, now.getUTCMonth(), now.getUTCDate()));
}

export function ageWhere(key: string, now = new Date()): Prisma.MemberWhereInput | null {
  if (key === "inconnu") return { birthDate: null };
  const band = AGE_BANDS.find((b) => b.key === key);
  if (!band) return null;
  // Né au plus tard il y a « min » ans, et après il y a « max + 1 » ans.
  return {
    birthDate: {
      lte: yearsAgo(band.min, now),
      ...(band.max !== null ? { gt: yearsAgo(band.max + 1, now) } : {}),
    },
  };
}

export function ageBandOf(birth: Date | null, now = new Date()) {
  if (!birth) return "inconnu";
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  const m = now.getUTCMonth() - birth.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < birth.getUTCDate())) age--;
  return AGE_BANDS.find((b) => age >= b.min && (b.max === null || age <= b.max))?.key ?? "inconnu";
}

const isOneOf = <T extends string>(v: string | undefined, values: Record<T, string>): v is T => !!v && Object.hasOwn(values, v);

export function readFilters(params: Record<string, string | string[] | undefined>): MemberFilters {
  const out: MemberFilters = {};
  for (const k of FILTER_KEYS) {
    const v = params[k];
    const s = (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 120);
    if (s) out[k] = s;
  }
  return out;
}

export function memberWhere(f: MemberFilters): Prisma.MemberWhereInput {
  const and: Prisma.MemberWhereInput[] = [];
  if (f.q) {
    const words = f.q.split(/\s+/).filter(Boolean).slice(0, 4);
    for (const w of words) {
      and.push({
        OR: [
          { firstName: { contains: w, mode: "insensitive" } },
          { lastName: { contains: w, mode: "insensitive" } },
          { title: { contains: w, mode: "insensitive" } },
          { phone: { contains: w.replace(/[\s.-]/g, "") } },
          { guardianPhone: { contains: w.replace(/[\s.-]/g, "") } },
          { email: { contains: w, mode: "insensitive" } },
          { neighborhood: { contains: w, mode: "insensitive" } },
        ],
      });
    }
  }
  if (f.categorie === "aucune") and.push({ category: null });
  else if (isOneOf<MemberCategory>(f.categorie, CATEGORY_LABELS)) and.push({ category: f.categorie });
  if (isOneOf<MembershipStatus>(f.statut, STATUS_LABELS)) and.push({ membershipStatus: f.statut });
  if (f.fonction) and.push({ functions: { has: f.fonction } });
  if (f.nationalite === "inconnue") and.push({ nationality: null });
  else if (f.nationalite) and.push({ nationality: f.nationalite });
  if (f.situation === "inconnue") and.push({ maritalStatus: null, AND: [NOT_CHILD] });
  else if (isOneOf<MaritalStatus>(f.situation, MARITAL_LABELS)) and.push({ maritalStatus: f.situation });
  if (f.quartier === "inconnu") and.push({ neighborhood: null });
  else if (f.quartier) and.push({ neighborhood: f.quartier });
  if (f.age) {
    const w = ageWhere(f.age);
    if (w) and.push(w);
  }
  if (f.pro === "inconnue") and.push({ professionalStatus: null, AND: [NOT_CHILD] });
  else if (isOneOf<ProfessionalStatus>(f.pro, PROFESSIONAL_LABELS)) and.push({ professionalStatus: f.pro });
  if (f.departement === "aucun") and.push({ memberships: { none: {} } });
  else if (f.departement) and.push({ memberships: { some: { departmentId: f.departement } } });
  if (f.manque && Object.hasOwn(MISSING, f.manque)) and.push(MISSING[f.manque].where);
  return and.length ? { AND: and } : {};
}

export function filterQuery(f: MemberFilters, extra: Record<string, string> = {}) {
  const p = new URLSearchParams();
  for (const k of FILTER_KEYS) if (f[k]) p.set(k, f[k]!);
  for (const [k, v] of Object.entries(extra)) {
    if (v) p.set(k, v);
    else p.delete(k);
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}

// Numéro de page lu dans l'adresse, borné (une valeur absurde ne doit pas
// faire échouer la requête).
export const readPage = (v: string | undefined) => {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, 10000) : 1;
};

export const activeFilterCount = (f: MemberFilters) => FILTER_KEYS.filter((k) => k !== "q" && f[k]).length;
