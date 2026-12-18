import { prisma } from "@ccr/database";
import { normalizePhone } from "./members";

// Campagne de mise à jour des fiches : pendant une à deux semaines, chaque
// adulte dont la fiche est incomplète la met à jour avec « Ma fiche ». À la
// date limite, le super administrateur décide de supprimer les fiches restées
// sans réponse (jamais celles des personnes protégées).

export const UPDATE_LINK = "https://ccr-famille-public.vercel.app/mise-a-jour";
const START = "campagne_fiches_debut";
const END = "campagne_fiches_fin";
// Recensement suspendu : le parcours « Je suis déjà membre » est fermé et la
// campagne gelée (ni relance ni suppression) tant que le formulaire n'est
// pas validé par les responsables.
const SUSPENDED = "recensement_suspendu";

export async function censusSuspended() {
  const row = await prisma.appSetting.findUnique({ where: { key: SUSPENDED } });
  return row?.value === "1";
}

export async function setCensusSuspended(on: boolean, by: string) {
  if (!on) {
    await prisma.appSetting.deleteMany({ where: { key: SUSPENDED } });
    return;
  }
  await prisma.appSetting.upsert({ where: { key: SUSPENDED }, create: { key: SUSPENDED, value: "1", updatedBy: by }, update: { value: "1", updatedBy: by } });
}

export async function getCampaign() {
  const rows = await prisma.appSetting.findMany({ where: { key: { in: [START, END] } } });
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  const start = get(START) ? new Date(get(START)!) : null;
  const end = get(END) ? new Date(get(END)!) : null;
  return { start, end, active: !!start && !!end };
}

export async function setCampaign(start: Date | null, end: Date | null, by: string) {
  if (!start || !end) {
    await prisma.appSetting.deleteMany({ where: { key: { in: [START, END] } } });
    return;
  }
  for (const [key, value] of [[START, start.toISOString()], [END, end.toISOString()]] as const) {
    await prisma.appSetting.upsert({ where: { key }, create: { key, value, updatedBy: by }, update: { value, updatedBy: by } });
  }
}

export const longDate = (d: Date) => d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Casablanca" });

type M = { lastName: string; phone: string | null; category: string | null; birthDate: Date | null; neighborhood: string | null; address: string | null; maritalStatus: string | null };

// Ce qui manque à la fiche d'un adulte.
export function missingFields(m: M) {
  const out: string[] = [];
  if (!m.lastName?.trim()) out.push("nom");
  if (!m.phone) out.push("téléphone");
  if (!m.category) out.push("homme ou femme");
  if (!m.birthDate) out.push("date de naissance");
  if (!m.maritalStatus) out.push("situation matrimoniale");
  if (!m.address) out.push("adresse");
  if (!m.neighborhood) out.push("quartier");
  return out;
}

export type CampaignRow = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  missing: string[];
  status: "complet" | "repondu" | "attente" | "sans-reponse";
  protectedReason: string | null;
};

// État de chaque adulte actif pour la campagne.
export async function campaignRows(start: Date | null): Promise<CampaignRow[]> {
  const [members, submissions] = await Promise.all([
    prisma.member.findMany({
      where: { membershipStatus: "ACTIVE", OR: [{ category: null }, { category: { not: "CHILD" } }] },
      orderBy: [{ firstName: "asc" }],
      select: {
        id: true, firstName: true, lastName: true, phone: true, category: true, birthDate: true, neighborhood: true, address: true, maritalStatus: true,
        user: { select: { id: true } },
        ledGroup: { select: { id: true } },
        memberships: { select: { role: true } },
        functions: true,
      },
    }),
    start ? prisma.memberSubmission.findMany({ where: { createdAt: { gte: start } }, select: { memberId: true, status: true, phone: true } }) : Promise.resolve([]),
  ]);
  const answered = new Set(submissions.filter((s) => s.memberId).map((s) => s.memberId!));
  const pendingPhones = new Set(submissions.filter((s) => s.status === "PENDING" && s.phone).map((s) => normalizePhone(s.phone)));
  return members.map((m) => {
    const missing = missingFields(m);
    const status: CampaignRow["status"] = answered.has(m.id)
      ? "repondu"
      : m.phone && pendingPhones.has(normalizePhone(m.phone))
        ? "attente"
        : missing.length === 0
          ? "complet"
          : "sans-reponse";
    const protectedReason = m.user
      ? "a un compte dans l'intranet"
      : m.ledGroup
        ? "responsable d'un groupe de suivi"
        : m.memberships.some((x) => /^(responsable|adjoint)/i.test(x.role ?? ""))
          ? "responsable dans un département"
          : m.functions.some((f) => /pasteur|ap[ôo]tre|ancien/i.test(f))
            ? "fonction pastorale"
            : null;
    return { id: m.id, firstName: m.firstName, lastName: m.lastName, phone: m.phone, missing, status, protectedReason };
  });
}

// Message personnel de relance (WhatsApp).
export function personalMessage(firstName: string, end: Date) {
  return [
    `Shalom ${firstName},`,
    "",
    `La communauté CCR Casablanca met à jour sa liste de membres. Votre fiche est incomplète : merci de la compléter *avant le ${longDate(end)}*, cela prend 2 minutes :`,
    UPDATE_LINK,
    "",
    "Choisissez « Je suis déjà membre », complétez puis envoyez.",
    "Sans mise à jour à cette date, la fiche sera retirée de notre liste.",
    "",
    "_Communication CCR Casablanca_",
  ].join("\n");
}

// Message pour le groupe de la communauté (avec le visuel et son QR code).
export function groupMessage(end: Date) {
  return [
    "*MISE À JOUR DES FICHES*",
    "",
    "Shalom famille,",
    "",
    `Nous mettons à jour la liste des membres de la communauté. Chacun est invité à compléter sa fiche *avant le ${longDate(end)}*. Cela prend 2 minutes : scannez le QR code ou ouvrez ce lien :`,
    UPDATE_LINK,
    "",
    "Choisissez « Je suis déjà membre ». Parents : inscrivez aussi vos enfants dans votre fiche.",
    "Les fiches non mises à jour à cette date seront retirées de notre liste.",
    "",
    "_Communication CCR Casablanca_",
  ].join("\n");
}
