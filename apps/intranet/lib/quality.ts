import { prisma, type Member, type Prisma } from "@ccr/database";
import { QUARTIERS_CASABLANCA } from "@ccr/ui/src/quartiers";
import { categoryFromTitle, normalizePhone, storeLastName, storePhone } from "./members";

// Qualité des fiches : doublons de toute la base et écritures à harmoniser.
// Les calculs sont faits en mémoire, rien n'est modifié sans validation.

const IGNORED_KEY = "doublons_ignores";
const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const TITLE_WORDS = new Set(["ancien", "ancienne", "maman", "papa", "respo", "pasteur", "pp", "diaco", "diacre", "mme", "mr", "couple", "frere", "soeur"]);
const words = (first: string, last: string) => [...new Set(plain(`${first} ${last}`).split(/[^a-z0-9]+/).filter((w) => w.length >= 2 && !TITLE_WORDS.has(w)))];

// Une seule lettre d'écart (« Kouassi » et « Kouasi »), sur des mots assez
// longs pour que ce soit une faute de frappe.
function almost(a: string, b: string) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

export type Fiche = Pick<Member, "id" | "title" | "firstName" | "lastName" | "phone" | "email" | "birthDate" | "category" | "membershipStatus" | "neighborhood" | "createdAt"> & { filled: number; presences: number; account: boolean };
export type Pair = { key: string; keep: Fiche; remove: Fiche; reasons: string[]; sure: boolean };

const pairKey = (a: string, b: string) => [a, b].sort().join(":");

export async function ignoredPairs() {
  const row = await prisma.appSetting.findUnique({ where: { key: IGNORED_KEY } });
  try {
    return new Set<string>(JSON.parse(row?.value ?? "[]"));
  } catch {
    return new Set<string>();
  }
}

export async function ignorePair(a: string, b: string, by: string) {
  const set = await ignoredPairs();
  set.add(pairKey(a, b));
  const value = JSON.stringify([...set]);
  await prisma.appSetting.upsert({ where: { key: IGNORED_KEY }, create: { key: IGNORED_KEY, value, updatedBy: by }, update: { value, updatedBy: by } });
}

// Doublon « certain » : mêmes nom et prénom, confirmés par le téléphone,
// l'e-mail ou la date de naissance. Tout le reste est à vérifier à l'œil.
export async function findAllDuplicates(): Promise<Pair[]> {
  const [members, ignored] = await Promise.all([
    prisma.member.findMany({ include: { user: { select: { id: true } }, _count: { select: { attendances: true } } }, orderBy: { createdAt: "asc" } }),
    ignoredPairs(),
  ]);
  const list = members.map((m) => {
    const values = [m.title, m.lastName, m.phone, m.email, m.neighborhood, m.address, m.maritalStatus, m.nationality, m.category, m.birthDate, m.professionalStatus, m.photoUrl, m.groupId];
    const fiche: Fiche = {
      id: m.id, title: m.title, firstName: m.firstName, lastName: m.lastName, phone: m.phone, email: m.email, birthDate: m.birthDate, category: m.category,
      membershipStatus: m.membershipStatus, neighborhood: m.neighborhood, createdAt: m.createdAt,
      filled: values.filter(Boolean).length, presences: m._count.attendances, account: !!m.user,
    };
    return { fiche, words: words(m.firstName, m.lastName), phone: normalizePhone(m.phone), email: m.email?.trim().toLowerCase() || null, birth: m.birthDate?.toISOString().slice(0, 10) ?? null };
  });
  const pairs: Pair[] = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      const common = a.words.filter((w) => b.words.includes(w)).length;
      const near = common + a.words.filter((w) => !b.words.includes(w) && b.words.some((v) => !a.words.includes(v) && almost(w, v))).length;
      if (!near) continue;
      const sameName = common === a.words.length && common === b.words.length;
      const typo = !sameName && near >= 2 && near === a.words.length && near === b.words.length;
      const included = near === Math.min(a.words.length, b.words.length);
      const samePhone = !!a.phone && a.phone === b.phone;
      const sameEmail = !!a.email && a.email === b.email;
      const sameBirth = !!a.birth && a.birth === b.birth;
      const child = (a.fiche.category === "CHILD") !== (b.fiche.category === "CHILD") && !!a.fiche.category && !!b.fiche.category;
      // Dates de naissance différentes, ou un adulte et un enfant : deux
      // personnes (souvent de la même famille).
      if ((a.birth && b.birth && !sameBirth) || child) continue;
      const contact = samePhone || sameEmail;
      const likely = (sameName && common >= 2) || typo || (included && (contact || sameBirth));
      if (!likely) continue;
      const key = pairKey(a.fiche.id, b.fiche.id);
      if (ignored.has(key)) continue;
      const differentPhones = !!a.phone && !!b.phone && !samePhone;
      const sure = sameName && common >= 2 && (contact || sameBirth) && !(differentPhones && !sameEmail) && !(a.fiche.account && b.fiche.account);
      const reasons = [
        sameName ? "même nom complet" : typo ? "une lettre d'écart" : "noms proches",
        samePhone ? "même téléphone" : differentPhones ? "téléphones différents" : null,
        sameEmail ? "même e-mail" : null,
        sameBirth ? "même date de naissance" : null,
        a.fiche.account && b.fiche.account ? "deux accès à l'intranet" : null,
      ].filter((r): r is string => !!r);
      // On garde la fiche qui a un accès, sinon la plus complète.
      const rank = (f: Fiche) => (f.account ? 1000 : 0) + f.filled * 10 + Math.min(f.presences, 9);
      const [keep, remove] = rank(b.fiche) > rank(a.fiche) ? [b.fiche, a.fiche] : [a.fiche, b.fiche];
      pairs.push({ key, keep, remove, reasons, sure });
    }
  }
  return pairs.sort((x, y) => Number(y.sure) - Number(x.sure) || x.keep.lastName.localeCompare(y.keep.lastName, "fr"));
}

// Ce qui reste à trier, pour l'alerte du tableau de bord.
export async function duplicateCounts() {
  const pairs = await findAllDuplicates();
  const sure = pairs.filter((p) => p.sure).length;
  return { sure, check: pairs.length - sure };
}

const QUARTIERS = new Map(QUARTIERS_CASABLANCA.map((q) => [plain(q).replace(/[^a-z0-9]/g, ""), q as string]));

// Mot par mot : « JOSUÉ » ou « josué » devient « Josué ». Une écriture déjà
// mixte (« McDonald ») et les petits mots (« de », « JP ») restent tels quels.
function tidyFirstName(raw: string) {
  return raw
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\p{L}+/gu, (w) => (w.length > 2 && (w === w.toUpperCase() || w === w.toLowerCase()) ? w[0].toLocaleUpperCase("fr") + w.slice(1).toLocaleLowerCase("fr") : w));
}

// Un seul numéro reconnaissable ; deux numéros dans la même case sont
// laissés tels quels, à corriger à la main.
function tidyPhone(raw: string | null) {
  if (!raw || /[\/,;]/.test(raw)) return raw;
  const stored = storePhone(raw);
  return stored && stored.length >= 10 && stored.length <= 15 ? stored : raw;
}

export type Fix = { id: string; name: string; changes: { field: string; label: string; before: string; after: string }[]; data: Prisma.MemberUpdateInput };

const CATEGORY = { MAN: "Homme", WOMAN: "Femme", CHILD: "Enfant" } as const;

export async function findFixes(): Promise<Fix[]> {
  const members = await prisma.member.findMany({ orderBy: [{ lastName: "asc" }, { firstName: "asc" }], select: { id: true, title: true, firstName: true, lastName: true, phone: true, guardianPhone: true, email: true, neighborhood: true, category: true } });
  const fixes: Fix[] = [];
  for (const m of members) {
    const after = {
      firstName: tidyFirstName(m.firstName),
      lastName: storeLastName(m.lastName),
      phone: tidyPhone(m.phone),
      guardianPhone: tidyPhone(m.guardianPhone),
      email: m.email?.trim().toLowerCase() || null,
      neighborhood: m.neighborhood ? QUARTIERS.get(plain(m.neighborhood).replace(/[^a-z0-9]/g, "")) ?? (m.neighborhood.trim().replace(/\s+/g, " ") || null) : null,
      category: m.category ?? categoryFromTitle(m.title),
    };
    const labels = { firstName: "Prénom", lastName: "Nom", phone: "Téléphone", guardianPhone: "Téléphone du parent", email: "E-mail", neighborhood: "Quartier", category: "Catégorie" } as const;
    const changes = (Object.keys(labels) as (keyof typeof labels)[])
      .filter((k) => (m[k] ?? null) !== (after[k] ?? null))
      .map((k) => {
        const show = (v: string | null) => (k === "category" && v ? CATEGORY[v as keyof typeof CATEGORY] : v) || "(vide)";
        return { field: k, label: labels[k], before: show(m[k]), after: show(after[k]) };
      });
    if (!changes.length) continue;
    fixes.push({ id: m.id, name: `${m.firstName} ${m.lastName}`.trim(), changes, data: Object.fromEntries(changes.map((c) => [c.field, after[c.field as keyof typeof after]])) });
  }
  return fixes;
}
