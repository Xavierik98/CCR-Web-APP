import { prisma, type Role } from "@ccr/database";
import { redirect } from "next/navigation";
import { cache } from "react";
import { sessionIdFromToken, trackActivity } from "./audit";
import { keepFormerAttendanceRole, leadsDepartment } from "./posts";
import { createSupabaseServerClient } from "./supabase";

// verified : session ouverte par la procédure complète (mot de passe puis
// code reçu par e-mail).
export type CurrentUser = { id: string; email: string; role: Role; verified?: boolean };

// Le compte Supabase prouve l'identité (lien de connexion par e-mail) ; la
// table User de l'intranet décide des droits. Un e-mail absent de cette table
// n'a accès à rien, même connecté.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email?.toLowerCase();
  if (!email) return null;
  let user = await prisma.user.findUnique({ where: { email } });
  if (user?.role === "ATTENDANCE_MANAGER") {
    await keepFormerAttendanceRole();
    user = await prisma.user.findUnique({ where: { email } });
  }
  if (!user) return null;
  const { data: session } = await supabase.auth.getSession();
  const sessionId = sessionIdFromToken(session.session?.access_token);
  const verified = !!sessionId && user.verifiedSessions.includes(sessionId);
  if (verified) await trackActivity({ ...user, email }, sessionId);
  return { id: user.id, email, role: user.role, verified };
});

export type Module =
  | "membres"
  | "presences"
  | "departements"
  | "collecte"
  | "social"
  | "sejour"
  | "actualites"
  | "fiches"
  | "taches"
  | "messages"
  | "besoins"
  | "suivi"
  | "utilisateurs";

type Level = "view" | "edit";
const ALL: Module[] = ["membres", "presences", "departements", "collecte", "social", "sejour", "actualites", "fiches", "taches", "messages", "besoins", "suivi", "utilisateurs"];

function grant(edit: Module[], view: Module[] = []): Partial<Record<Module, Level>> {
  const out: Partial<Record<Module, Level>> = {};
  for (const m of view) out[m] = "view";
  for (const m of edit) out[m] = "edit";
  return out;
}

// Qui peut consulter ou modifier quoi (décisions du 26/11) :
// - le pasteur voit tout et peut tout modifier, sauf les accès ;
// - seuls trésoriers, pasteur et super administrateur voient les finances ;
// - la communication ne fait que valider présences et absences ;
// - chacun voit les tâches qui lui sont assignées (Mes tâches), seuls les
//   rôles avec "taches" en écriture en attribuent.
const MATRIX: Record<Role, Partial<Record<Module, Level>>> = {
  SUPER_ADMIN: grant(ALL),
  PASTOR: grant(ALL.filter((m) => m !== "utilisateurs")),
  // États de besoin : « edit » = valider ou refuser (pasteur, trésorerie,
  // super administrateur) ; « view » = voir et rédiger ceux de ses départements.
  // Suivi pastoral : le pasteur (et l'assistant pasteur, même rôle) le
  // supervise ; l'administration le consulte ; chaque responsable de groupe
  // de suivi le voit et met à jour son groupe (calculé, voir lib/follow-up).
  ADMIN: grant(["membres", "presences", "departements", "actualites", "fiches", "taches", "messages"], ["besoins", "suivi"]),
  SECRETARY: grant(["membres", "presences", "departements", "actualites", "fiches", "taches", "messages"], ["besoins", "suivi"]),
  TREASURER: grant(["collecte", "besoins"], ["membres"]),
  COMMUNICATION: grant(["presences"], ["besoins"]),
  // « Selon son poste » : aucun droit fixe. Un membre du protocole pointe les
  // présences, un responsable gère son département, et tout suit dès que son
  // poste change (voir lib/posts et lib/children).
  ATTENDANCE_MANAGER: {},
  SOCIAL_SUPPORT: grant(["social", "sejour", "actualites"], ["membres", "besoins"]),
  // Dossiers de séjour : données très sensibles, module séparé du social,
  // ouvert au responsable de la jeunesse (beaucoup d'étudiants concernés).
  YOUTH_LEADER: grant(["sejour"], ["membres", "presences", "departements", "besoins"]),
  // Responsables : uniquement leur(s) département(s) et leurs états de
  // besoin (filtrés dans les pages, voir visibleDepartmentIds).
  DEPARTMENT_LEADER: grant([], ["departements", "besoins"]),
  GROUP_LEADER: grant([], ["departements", "besoins"]),
  READ_ONLY: grant([], ["membres", "presences", "departements", "actualites"]),
};

export function canView(role: Role, module: Module) {
  return MATRIX[role][module] !== undefined;
}

export function canEdit(role: Role, module: Module) {
  return MATRIX[role][module] === "edit";
}

// Rubriques ouvertes d'office à qui dirige un département, quel que soit le
// rôle de son compte (les pages ne montrent que ses départements).
const LEADER_MODULES: Module[] = ["departements", "besoins"];

export async function canOpen(user: CurrentUser, module: Module) {
  return canView(user.role, module) || (LEADER_MODULES.includes(module) && (await leadsDepartment(user.id)));
}

// Pour les adresses /api et les exports : la personne, seulement si sa
// session a suivi toute la procédure et n'a pas été révoquée depuis.
export async function getVerifiedUser(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user?.verified ? user : null;
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?erreur=acces");
  // Seule une session ouverte avec le mot de passe puis le code reçu par
  // e-mail donne accès (toute autre session est refusée).
  if (!user.verified) redirect("/login?erreur=session");
  return user;
}

// À appeler en tête de chaque page (level "view") et de chaque action
// serveur qui modifie des données (level "edit").
export async function requireAccess(module: Module, level: Level = "view"): Promise<CurrentUser> {
  const user = await requireUser();
  const ok = level === "edit" ? canEdit(user.role, module) : await canOpen(user, module);
  if (!ok) {
    // Trace dans le journal de sécurité (page Connexions).
    await import("./rate-limit").then((m) => m.securityEvent("ACCESS_DENIED", `${user.email} → ${module}${level === "edit" ? " (modification)" : ""}`, { userId: user.id })).catch(() => {});
    redirect("/tableau-de-bord?erreur=role");
  }
  return user;
}

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super administrateur",
  PASTOR: "Pasteur",
  TREASURER: "Trésorier",
  COMMUNICATION: "Présences (communication)",
  ADMIN: "Administrateur",
  SECRETARY: "Secrétariat",
  DEPARTMENT_LEADER: "Responsable",
  GROUP_LEADER: "Responsable",
  SOCIAL_SUPPORT: "Accompagnement social",
  YOUTH_LEADER: "Responsable de la jeunesse",
  ATTENDANCE_MANAGER: "Selon son poste",
  READ_ONLY: "Lecture seule",
};

// Rôles proposés à l'attribution (les anciens rôles fusionnés n'y sont plus).
export const ASSIGNABLE_ROLES = (Object.keys(ROLE_LABELS) as Role[]).filter((r) => r !== "GROUP_LEADER");
export const ASSIGNABLE_ROLE_LABELS = Object.fromEntries(ASSIGNABLE_ROLES.map((r) => [r, ROLE_LABELS[r]])) as Record<string, string>;

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  SUPER_ADMIN: "Tout, y compris l'attribution des rôles.",
  PASTOR: "Voit et modifie tout, sauf les accès ; supervise le suivi (à donner aussi à l'assistant pasteur).",
  TREASURER: "Collecte et engagements ; consulte les membres.",
  COMMUNICATION: "Valide les présences et absences, rien d'autre.",
  ADMIN: "Membres, présences, départements, actualités, fiches, tâches, messages du site ; consulte le suivi.",
  SECRETARY: "Membres, présences, départements, actualités, fiches, tâches, messages du site ; consulte le suivi.",
  DEPARTMENT_LEADER: "Ce qu'il dirige : son département (équipe, programme, états de besoin) et, s'il en a un, son groupe de suivi.",
  GROUP_LEADER: "Ancien rôle, remplacé par « Responsable ».",
  SOCIAL_SUPPORT: "Stock de dons, demandes de soutien, appels aux dons et actualités, dossiers de séjour ; consulte les membres.",
  YOUTH_LEADER: "Dossiers de séjour (procédures, documents manquants, expirations) ; consulte membres, présences et départements.",
  ATTENDANCE_MANAGER: "Suit son poste dans les départements : tout le protocole pointe les présences, son responsable et son adjoint les gèrent en entier. Le changement de poste suffit.",
  READ_ONLY: "Consultation seule.",
};

// Nom affiché de la personne connectée : sa fiche membre liée, ou une fiche
// portant la même adresse e-mail, sinon le début de l'adresse.
export const getDisplayName = cache(async (user: CurrentUser) => {
  const row = await prisma.user.findUnique({
    where: { id: user.id },
    select: { member: { select: { firstName: true, lastName: true, title: true } } },
  });
  const member =
    row?.member ??
    (await prisma.member.findFirst({
      where: { email: { equals: user.email, mode: "insensitive" } },
      select: { firstName: true, lastName: true, title: true },
    }));
  if (member && (member.firstName || member.lastName)) {
    return {
      full: [member.title, member.firstName, member.lastName].filter(Boolean).join(" "),
      first: member.firstName || member.lastName,
      initials: `${member.firstName?.[0] ?? ""}${member.lastName?.[0] ?? ""}`.toUpperCase() || user.email.slice(0, 2).toUpperCase(),
    };
  }
  const local = user.email.split("@")[0].replace(/[._-]+/g, " ");
  const pretty = local.replace(/\b\w/g, (c) => c.toUpperCase());
  return { full: pretty, first: pretty.split(" ")[0], initials: user.email.slice(0, 2).toUpperCase() };
});
