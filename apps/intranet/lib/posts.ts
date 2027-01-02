import { prisma, type Prisma } from "@ccr/database";
import { cache } from "react";
import { intranetRolesFor, sameDepartment } from "./department-roles";

// Postes et responsabilités : une seule source, le rôle de la personne dans
// son département (et les groupes ou rassemblements de maison qu'elle
// dirige). La fiche membre, les badges, le site et les droits d'accès en
// découlent ; rien n'est à ressaisir ailleurs.

const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export type Level = "lead" | "deputy" | "member";

export function levelOf(role: string | null | undefined): Level {
  const r = plain(role ?? "");
  if (/\badjoint/.test(r) || /^(vice|co)[- ]?(responsable|leader)/.test(r)) return "deputy";
  if (/^(responsable|respo\b|resp\b)/.test(r)) return "lead";
  return "member";
}

// Les mêmes règles, pour les recherches en base.
export const LEAD_ROLE: Prisma.DepartmentMembershipWhereInput = {
  role: { startsWith: "Responsable", mode: "insensitive" },
  NOT: { role: { contains: "adjoint", mode: "insensitive" } },
};

// Écriture unique d'un poste : « resp. », « RESPONSABLE » et « Responsable »
// sont le même. Un intitulé particulier est gardé tel quel.
export function cleanRole(departmentName: string, raw: string | null | undefined) {
  const text = (raw ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  if (!text) return null;
  const known = intranetRolesFor(departmentName).find((r) => plain(r) === plain(text));
  if (known) return known;
  const simple = plain(text).replace(/\(e\)/g, "").replace(/[.\s-]/g, "");
  if (/^((responsable|respo|resp)?adjointe?|(vice|co)responsable)$/.test(simple)) return "Adjoint";
  if (/^(responsable|respo|resp)$/.test(simple)) return "Responsable";
  return text[0]!.toUpperCase() + text.slice(1);
}

// --- Fonctions de la fiche membre qui découlent d'un poste réel ------------

export const POST_FUNCTIONS = {
  lead: "Responsable de département",
  deputy: "Adjoint(e) de département",
  subgroup: "Responsable de groupe dans un département",
  house: "Responsable de rassemblement de maison",
} as const;
const DERIVED = new Set<string>(Object.values(POST_FUNCTIONS));
export const isDerivedFunction = (f: string) => DERIVED.has(f);

type Db = Prisma.TransactionClient | typeof prisma;

// Ce que la personne dirige réellement, aujourd'hui.
async function realFunctions(memberIds: string[], db: Db = prisma) {
  const [rows, groups, houses] = await Promise.all([
    db.departmentMembership.findMany({ where: { memberId: { in: memberIds }, role: { not: null } }, select: { memberId: true, role: true } }),
    db.departmentSubgroup.findMany({ where: { leaderMemberId: { in: memberIds } }, select: { leaderMemberId: true } }),
    db.houseChurch.findMany({ where: { leaderId: { in: memberIds } }, select: { leaderId: true } }),
  ]);
  const out = new Map(memberIds.map((id) => [id, new Set<string>()]));
  for (const r of rows) {
    const level = levelOf(r.role);
    if (level !== "member") out.get(r.memberId)?.add(POST_FUNCTIONS[level]);
  }
  for (const g of groups) out.get(g.leaderMemberId!)?.add(POST_FUNCTIONS.subgroup);
  for (const h of houses) out.get(h.leaderId!)?.add(POST_FUNCTIONS.house);
  return out;
}

// Entoure tout changement de poste : la fiche suit aussitôt. Une mention
// ancienne sans poste derrière n'est pas effacée en silence, elle est
// signalée dans « Qualité des fiches ».
export async function withPosts<T>(memberIds: (string | null | undefined)[], work: () => Promise<T>): Promise<T> {
  const ids = [...new Set(memberIds.filter((x): x is string => !!x))];
  const before = await realFunctions(ids);
  const result = await work();
  const after = await realFunctions(ids);
  const members = await prisma.member.findMany({ where: { id: { in: ids } }, select: { id: true, functions: true } });
  for (const m of members) {
    const now = after.get(m.id)!;
    const was = before.get(m.id)!;
    const next = [...new Set([...m.functions.filter((f) => !was.has(f) || now.has(f)), ...now])];
    if (next.length !== m.functions.length || next.some((f) => !m.functions.includes(f))) {
      await prisma.member.update({ where: { id: m.id }, data: { functions: next } });
    }
  }
  return result;
}

// --- Écarts à régler -------------------------------------------------------

export type PostGap = {
  memberId: string;
  name: string;
  claim: string;
  level: "lead" | "deputy" | null; // null : groupe ou rassemblement de maison
  departmentId: string | null; // département le plus probable
  departments: { id: string; name: string; role: string | null }[];
};

// « Responsable de la jeunesse » : la mention nomme elle-même le département.
function namedDepartment(claim: string, departments: { id: string; name: string }[]) {
  const c = plain(claim).replace("tresorerie", "finances").replace("chantres", "louange").replace("protocole", "service d'ordre");
  return departments.find((d) => plain(d.name).split(/[^a-z']+/).some((w) => w.length > 4 && c.includes(w)) || (c.includes("glad") && sameDepartment(d.name, "Louange")))?.id ?? null;
}

export async function findPostGaps() {
  const [departments, members] = await Promise.all([
    prisma.department.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.member.findMany({
      where: { membershipStatus: "ACTIVE", OR: [{ functions: { isEmpty: false } }, { memberships: { some: { role: { not: null } } } }] },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: { id: true, firstName: true, lastName: true, functions: true, memberships: { select: { id: true, role: true, department: { select: { id: true, name: true } } } } },
    }),
  ]);
  const real = await realFunctions(members.map((m) => m.id));
  const gaps: PostGap[] = [];
  const missing: { memberId: string; add: string[] }[] = [];
  const roles: { id: string; role: string | null }[] = [];
  for (const m of members) {
    const has = real.get(m.id)!;
    const add = [...has].filter((f) => !m.functions.includes(f));
    if (add.length) missing.push({ memberId: m.id, add });
    for (const ms of m.memberships) {
      const clean = cleanRole(ms.department.name, ms.role);
      if (clean !== ms.role) roles.push({ id: ms.id, role: clean });
    }
    for (const claim of m.functions) {
      const level = levelOf(claim);
      if (level === "member") continue;
      const other = claim === POST_FUNCTIONS.subgroup || claim === POST_FUNCTIONS.house;
      const named = isDerivedFunction(claim) ? null : namedDepartment(claim, departments);
      // Un intitulé libre qui ne nomme aucun département ne se vérifie pas.
      if (!isDerivedFunction(claim) && !named) continue;
      const ok = named ? m.memberships.some((ms) => ms.department.id === named && levelOf(ms.role) === level) : has.has(claim);
      if (ok) continue;
      gaps.push({
        memberId: m.id,
        name: `${m.firstName} ${m.lastName}`.trim(),
        claim,
        level: other ? null : level,
        departmentId: named ?? (m.memberships.length === 1 ? m.memberships[0]!.department.id : null),
        departments: m.memberships.map((ms) => ({ ...ms.department, role: ms.role })),
      });
    }
  }
  return { gaps, missing, roles, departments };
}

// Ce qui ne demande aucun choix : la fiche reprend le poste réel, et les
// intitulés sont écrits partout de la même façon.
export async function syncPosts() {
  const { missing, roles } = await findPostGaps();
  for (const r of roles) await prisma.departmentMembership.update({ where: { id: r.id }, data: { role: r.role } });
  for (const m of missing) {
    const cur = await prisma.member.findUnique({ where: { id: m.memberId }, select: { functions: true } });
    if (cur) await prisma.member.update({ where: { id: m.memberId }, data: { functions: [...new Set([...cur.functions, ...m.add])] } });
  }
  return missing.length + roles.length;
}

// --- Postes de la personne connectée ---------------------------------------

export type MyPost = { departmentId: string; name: string; level: Level };

// Seulement les membres actifs : quelqu'un qui part perd aussitôt ses droits.
export const postsOf = cache(async (userId: string): Promise<MyPost[]> => {
  const row = await prisma.user.findUnique({
    where: { id: userId },
    select: { member: { select: { membershipStatus: true, category: true, memberships: { select: { role: true, department: { select: { id: true, name: true } } } } } } },
  });
  if (!row?.member || row.member.membershipStatus !== "ACTIVE" || row.member.category === "CHILD") return [];
  return row.member.memberships.map((m) => ({ departmentId: m.department.id, name: m.department.name, level: levelOf(m.role) }));
});

export const isProtocol = (departmentName: string) => sameDepartment(departmentName, "Service d'ordre") || /accueil/i.test(departmentName);

export async function leadsDepartment(userId: string) {
  return (await postsOf(userId)).some((p) => p.level === "lead");
}

// Toute l'équipe du protocole (service d'ordre), responsables d'abord.
export async function protocolTeam() {
  const rows = await prisma.departmentMembership.findMany({
    where: { member: { membershipStatus: "ACTIVE", OR: [{ category: null }, { category: { not: "CHILD" } }] } },
    select: {
      role: true,
      department: { select: { id: true, name: true } },
      member: { select: { id: true, title: true, firstName: true, lastName: true, email: true, phone: true, user: { select: { email: true, role: true } } } },
    },
    orderBy: [{ member: { lastName: "asc" } }, { member: { firstName: "asc" } }],
  });
  const rank = { lead: 0, deputy: 1, member: 2 };
  const seen = new Set<string>();
  return rows
    .filter((r) => isProtocol(r.department.name))
    .map((r) => ({ ...r, level: levelOf(r.role) }))
    .sort((a, b) => rank[a.level] - rank[b.level])
    .filter((r) => !seen.has(r.member.id) && seen.add(r.member.id));
}

// Le rôle « Selon son poste » reprend une ancienne valeur de la base, qui
// voulait dire « Présences (communication) ». Les comptes d'avant passent une
// seule fois à ce rôle-là : ils gardent exactement leurs droits.
let converted = false;
export async function keepFormerAttendanceRole() {
  if (converted) return;
  const key = "roles:selon-poste";
  if (!(await prisma.appSetting.findUnique({ where: { key } }))) {
    await prisma
      .$transaction([
        prisma.appSetting.create({ data: { key, value: new Date().toISOString() } }),
        prisma.user.updateMany({ where: { role: "ATTENDANCE_MANAGER" }, data: { role: "COMMUNICATION" } }),
      ])
      // Fait au même instant par une autre demande : la clé existe déjà.
      .catch(async (e) => {
        if (!(await prisma.appSetting.findUnique({ where: { key } }))) throw e;
      });
  }
  converted = true;
}
