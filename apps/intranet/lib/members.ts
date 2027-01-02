import { prisma, type Member } from "@ccr/database";
import { levelOf } from "./posts";
import { moveTasks } from "./task-links";

// Deux fiches d'une même personne : on garde le poste le plus élevé.
const RANK = { lead: 2, deputy: 1, member: 0 };
const higherRole = (a: string | null, b: string | null) => (RANK[levelOf(b)] > RANK[levelOf(a)] ? b : a ?? b);

// Fonctions et responsabilités dans la communauté (une personne peut en
// avoir plusieurs). Liste à faire valider par les responsables avant le
// recensement. « Membre » reste pour l'intranet : c'est l'absence de
// responsabilité particulière.
export const CHURCH_FUNCTIONS = [
  "Pasteur principal",
  "Assistant pasteur",
  "Ancien",
  "Ancienne",
  "Diacre",
  "Diaconesse",
  "Responsable de département",
  "Adjoint(e) de département",
  "Responsable de groupe dans un département",
  "Responsable de rassemblement de maison",
  "Membre",
];

// Ce que le formulaire « Ma fiche » propose (sans « Membre »).
export const FORM_FUNCTIONS = CHURCH_FUNCTIONS.filter((f) => f !== "Membre");


export function normalizePhone(raw: string | null | undefined) {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("2120") && digits.length === 13) return digits.slice(4);
  if (digits.startsWith("00212") && digits.length === 14) return digits.slice(5);
  if (digits.startsWith("212") && digits.length === 12) return digits.slice(3);
  if (digits.length === 10 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

const TITLES = new Set(["ancien", "maman", "papa", "respo", "pasteur", "pp", "diaco", "mme", "mr", "couple", "frere", "soeur"]);

function nameTokens(first: string, last: string) {
  return new Set(
    `${first} ${last}`
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !TITLES.has(w)),
  );
}

// Fiches qui désignent probablement la même personne : même téléphone, ou
// noms qui se recoupent (tous les mots de l'un présents dans l'autre).
export async function findDuplicates(
  person: { firstName: string; lastName: string; phone?: string | null; email?: string | null },
  excludeId?: string,
  limit = 5,
) {
  const phone = normalizePhone(person.phone);
  const email = person.email?.trim().toLowerCase() || null;
  const tokens = nameTokens(person.firstName, person.lastName);
  const candidates = await prisma.member.findMany({
    where: excludeId ? { NOT: { id: excludeId } } : {},
    select: { id: true, firstName: true, lastName: true, phone: true, email: true, category: true, membershipStatus: true },
  });
  const scored = candidates
    .map((m) => {
      let score = 0;
      if (phone && normalizePhone(m.phone) === phone) score += 10;
      if (email && m.email?.toLowerCase() === email) score += 10;
      const other = nameTokens(m.firstName, m.lastName);
      const common = [...tokens].filter((t) => other.has(t)).length;
      if (common > 0 && tokens.size > 0 && other.size > 0) {
        if (common === Math.min(tokens.size, other.size)) score += common >= 2 ? 6 : 3;
        else score += common;
      }
      return { member: m, score };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

// La même personne à coup sûr par le nom : au moins un nom et un prénom, tous
// identiques, même catégorie, et pas de numéros qui se contredisent.
export async function findSamePerson(p: { firstName: string; lastName: string; phone: string | null; category: "MAN" | "WOMAN" | "CHILD" | null }) {
  const mine = nameTokens(p.firstName, p.lastName);
  if (mine.size < 2) return undefined;
  const candidates = await prisma.member.findMany({
    where: p.category ? { OR: [{ category: p.category }, { category: null }] } : {},
    select: { id: true, firstName: true, lastName: true, phone: true, guardianPhone: true },
  });
  const phone = normalizePhone(p.phone);
  const same = candidates.filter((m) => {
    const other = nameTokens(m.firstName, m.lastName);
    const theirs = normalizePhone(p.category === "CHILD" ? m.guardianPhone : m.phone);
    return other.size === mine.size && [...mine].every((t) => other.has(t)) && !(phone && theirs && phone !== theirs);
  });
  // Deux homonymes déjà connus : impossible de choisir à leur place.
  return same.length === 1 ? { member: same[0] } : undefined;
}

const FILLABLE: (keyof Member)[] = [
  "title",
  "firstName",
  "lastName",
  "phone",
  "email",
  "neighborhood",
  "address",
  "maritalStatus",
  "nationality",
  "photoUrl",
  "category",
  "birthDate",
  "guardianId",
  "guardianName",
  "guardianPhone",
  "followUpStatus",
  "followUpNote",
  "followUpAt",
  "followUpBy",
  "professionalStatus",
  "groupId",
  "departedAt",
  "departureReason",
];

// Fusionne `removeId` dans `keepId` puis supprime `removeId`. La fiche gardée
// est prioritaire ; ses champs vides sont complétés par l'autre. Présences,
// départements, engagements, dossier social, accès et fiches soumises sont
// rattachés à la fiche gardée : rien n'est perdu. Une copie de la fiche
// retirée est gardée 90 jours. Refusé si les deux ont un accès à l'intranet :
// il faut d'abord choisir lequel garder.
export async function mergeMembers(keepId: string, removeId: string, by?: string): Promise<"ok" | "comptes"> {
  if (keepId === removeId) throw new Error("Une fiche ne peut pas être fusionnée avec elle-même.");
  const accounts = await prisma.user.count({ where: { memberId: { in: [keepId, removeId] } } });
  if (accounts > 1) return "comptes";

  await prisma.$transaction(async (tx) => {
    const [keep, remove] = await Promise.all([
      tx.member.findUniqueOrThrow({ where: { id: keepId }, include: { socialSupport: true, user: true, ledGroup: true } }),
      tx.member.findUniqueOrThrow({ where: { id: removeId }, include: { socialSupport: true, user: true, ledGroup: true } }),
    ]);

    const { socialSupport: _social, user: _user, ledGroup: _group, qrToken: _qr, ...fiche } = remove;
    const memberships = await tx.departmentMembership.findMany({ where: { memberId: removeId }, select: { departmentId: true, role: true, belongs: true, serves: true, subgroupId: true } });
    await tx.mergeLog.create({ data: { keptId: keepId, removedId: removeId, mergedBy: by ?? null, snapshot: JSON.parse(JSON.stringify({ fiche, memberships })) } });
    await tx.mergeLog.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 90 * 86400000) } } });

    const data: Record<string, unknown> = {};
    for (const key of FILLABLE) {
      const k = keep[key];
      if ((k === null || k === "") && remove[key] !== null && remove[key] !== "") data[key] = remove[key];
    }
    data.functions = [...new Set([...keep.functions, ...remove.functions])];
    const notes = [keep.notes, remove.notes ? `Fusionné avec la fiche « ${remove.firstName} ${remove.lastName} » :\n${remove.notes}` : null]
      .filter(Boolean)
      .join("\n\n");
    data.notes = notes || null;
    if (keep.membershipStatus !== "ACTIVE" && remove.membershipStatus === "ACTIVE") data.membershipStatus = "ACTIVE";

    // Le jeton QR est unique : on libère celui de la fiche supprimée d'abord.
    const qrToken = keep.qrToken ?? remove.qrToken;
    if (remove.qrToken) await tx.member.update({ where: { id: removeId }, data: { qrToken: null } });

    // Présences : on garde une seule ligne par rassemblement.
    const keptEvents = new Set(
      (await tx.attendance.findMany({ where: { memberId: keepId }, select: { eventId: true } })).map((a) => a.eventId),
    );
    await tx.attendance.updateMany({
      where: { memberId: removeId, eventId: { notIn: [...keptEvents] } },
      data: { memberId: keepId },
    });

    // Départements : la fonction de la fiche gardée prime, sinon celle de l'autre.
    const keptMemberships = await tx.departmentMembership.findMany({ where: { memberId: keepId } });
    for (const ms of await tx.departmentMembership.findMany({ where: { memberId: removeId } })) {
      const existing = keptMemberships.find((k) => k.departmentId === ms.departmentId);
      if (!existing) await tx.departmentMembership.update({ where: { id: ms.id }, data: { memberId: keepId } });
      else {
        await tx.departmentMembership.update({
          where: { id: existing.id },
          data: { role: higherRole(existing.role, ms.role), subgroupId: existing.subgroupId ?? ms.subgroupId, belongs: existing.belongs || ms.belongs, serves: existing.serves || ms.serves },
        });
      }
    }
    // Un seul département d'appartenance : celui de la fiche gardée prime.
    const belongs = await tx.departmentMembership.findMany({ where: { memberId: keepId, belongs: true }, select: { id: true } });
    if (belongs.length > 1) {
      const first = keptMemberships.find((k) => k.belongs)?.id ?? belongs[0].id;
      await tx.departmentMembership.updateMany({ where: { memberId: keepId, belongs: true, NOT: { id: first } }, data: { belongs: false } });
    }

    // Tout ce qui désigne la personne ailleurs suit la fiche gardée.
    await tx.member.updateMany({ where: { guardianId: removeId, NOT: { id: keepId } }, data: { guardianId: keepId } });
    await tx.serviceLead.updateMany({ where: { memberId: removeId }, data: { memberId: keepId } });
    await tx.stockMovement.updateMany({ where: { beneficiaryMemberId: removeId }, data: { beneficiaryMemberId: keepId } });
    await tx.supportRequest.updateMany({ where: { memberId: removeId }, data: { memberId: keepId } });
    await tx.houseChurch.updateMany({ where: { leaderId: removeId }, data: { leaderId: keepId } });
    await tx.departmentSubgroup.updateMany({ where: { leaderMemberId: removeId }, data: { leaderMemberId: keepId } });
    await tx.certificate.updateMany({ where: { memberId: removeId }, data: { memberId: keepId } });
    await tx.attendance.updateMany({ where: { viaMemberId: removeId }, data: { viaMemberId: keepId } });
    const seen = (await tx.ecodimProgress.findMany({ where: { memberId: keepId }, select: { lessonId: true } })).map((p) => p.lessonId);
    await tx.ecodimProgress.updateMany({ where: { memberId: removeId, lessonId: { notIn: seen } }, data: { memberId: keepId } });
    await tx.ecodimProgress.deleteMany({ where: { memberId: removeId } });

    await tx.pledge.updateMany({ where: { memberId: removeId }, data: { memberId: keepId } });
    await tx.memberSubmission.updateMany({ where: { memberId: removeId }, data: { memberId: keepId } });

    if (remove.socialSupport) {
      if (!keep.socialSupport) {
        await tx.socialSupportRecord.update({ where: { memberId: removeId }, data: { memberId: keepId } });
      } else {
        const s = remove.socialSupport;
        const k = keep.socialSupport;
        await tx.socialSupportRecord.update({
          where: { memberId: keepId },
          data: {
            documentNumber: k.documentNumber ?? s.documentNumber,
            documentExpiry: k.documentExpiry ?? s.documentExpiry,
            procedureStartedAt: k.procedureStartedAt ?? s.procedureStartedAt,
            lastProgressAt: k.lastProgressAt ?? s.lastProgressAt,
            lastReportedAt: k.lastReportedAt ?? s.lastReportedAt,
            missingDocuments: k.missingDocuments.length ? k.missingDocuments : s.missingDocuments,
            hasRenewalDocuments: k.hasRenewalDocuments ?? s.hasRenewalDocuments,
            renewalDifficulty: k.renewalDifficulty ?? s.renewalDifficulty,
          },
        });
      }
    }

    if (remove.user && !keep.user) await tx.user.update({ where: { id: remove.user.id }, data: { memberId: keepId } });
    if (remove.ledGroup) {
      await tx.group.update({
        where: { id: remove.ledGroup.id },
        data: { leaderMemberId: keep.ledGroup ? null : keepId },
      });
    }

    await tx.member.update({ where: { id: keepId }, data: { ...data, ...(data.guardianId === keepId ? { guardianId: null } : {}), qrToken } });
    await moveTasks(tx, remove, keep);
    await tx.member.delete({ where: { id: removeId } });
  }, { timeout: 20000 });
  return "ok";
}

// Titre qui indique le sexe (Mme, Maman, Sœur… ou M., Papa, Frère) : la
// catégorie Femme ou Homme en découle, sans toucher aux enfants.
const WOMAN_TITLES = ["Mme", "Maman", "Sœur", "Diaconesse"];
const MAN_TITLES = ["M.", "Papa", "Frère"];
export function categoryFromTitle(title: string | null | undefined) {
  if (!title) return null;
  if (WOMAN_TITLES.includes(title)) return "WOMAN" as const;
  if (MAN_TITLES.includes(title)) return "MAN" as const;
  return null;
}

// --- Règles communes à tous les ajouts (fiche intranet, ajout express des
// présences, « Ma fiche », validation des fiches) ---

// Téléphone enregistré toujours au même format : 06/07… pour le Maroc,
// chiffres internationaux sinon.
export function storePhone(raw: string | null | undefined) {
  const n = normalizePhone(raw);
  if (!n) return null;
  return n.length === 9 ? `0${n}` : n;
}

// NOM en majuscules, prénom tel que saisi.
export const storeLastName = (v: string | null | undefined) => (v ?? "").trim().replace(/\s+/g, " ").toUpperCase().slice(0, 80);
export const storeFirstName = (v: string | null | undefined) => (v ?? "").trim().replace(/\s+/g, " ").slice(0, 80);

// Un enfant est rattaché à l'Écodim (rôle « Enfant ») dès son ajout.
export async function attachChildToEcodim(memberId: string) {
  const ecodim = await prisma.department.findFirst({ where: { name: { contains: "codim", mode: "insensitive" } }, select: { id: true } });
  if (!ecodim) return;
  await prisma.departmentMembership.upsert({
    where: { memberId_departmentId: { memberId, departmentId: ecodim.id } },
    create: { memberId, departmentId: ecodim.id, role: "Enfant" },
    update: {},
  });
}

// Enfants déclarés par un parent dans « Ma fiche » : créés (ou complétés)
// à la validation, rattachés au parent et à l'Écodim. Un enfant déjà connu
// sous ce parent avec le même prénom n'est pas recréé.
export async function addDeclaredChildren(parent: { id: string; lastName: string }, raw: unknown) {
  const list = (Array.isArray(raw) ? raw : []) as { firstName?: string; lastName?: string; birthDate?: string | null }[];
  const key = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  let added = 0;
  for (const c of list.slice(0, 6)) {
    const firstName = storeFirstName(c.firstName);
    if (firstName.length < 2) continue;
    const lastName = storeLastName(c.lastName || parent.lastName);
    const birthDate = c.birthDate && /^\d{4}-\d{2}-\d{2}$/.test(c.birthDate) ? new Date(`${c.birthDate}T00:00:00Z`) : null;
    const siblings = await prisma.member.findMany({ where: { guardianId: parent.id, category: "CHILD" }, select: { id: true, firstName: true, birthDate: true } });
    const known = siblings.find((s) => key(s.firstName) === key(firstName));
    if (known) {
      if (!known.birthDate && birthDate) await prisma.member.update({ where: { id: known.id }, data: { birthDate } });
      continue;
    }
    // L'autre parent (ou l'Écodim) l'a déjà inscrit : même nom complet et pas de
    // date de naissance contraire. On complète sa fiche au lieu d'en créer une.
    const mine = nameTokens(firstName, lastName);
    const same = (await prisma.member.findMany({ where: { category: "CHILD" }, select: { id: true, firstName: true, lastName: true, birthDate: true, guardianId: true } })).filter((c) => {
      const other = nameTokens(c.firstName, c.lastName);
      return mine.size >= 2 && other.size === mine.size && [...mine].every((t) => other.has(t)) && !(birthDate && c.birthDate && birthDate.getTime() !== c.birthDate.getTime());
    });
    if (same.length === 1) {
      const c = same[0];
      await prisma.member.update({ where: { id: c.id }, data: { ...(c.guardianId ? {} : { guardianId: parent.id }), ...(!c.birthDate && birthDate ? { birthDate } : {}) } });
      await attachChildToEcodim(c.id);
      continue;
    }
    const child = await prisma.member.create({
      data: { firstName, lastName, birthDate, category: "CHILD", membershipStatus: "ACTIVE", guardianId: parent.id, notes: `Déclaré(e) par son parent dans « Ma fiche » le ${new Date().toLocaleDateString("fr-FR")}.` },
    });
    await attachChildToEcodim(child.id);
    added++;
  }
  return added;
}
