import { prisma } from "@ccr/database";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { WelcomeSplash } from "@/components/splash";
import { AppShell } from "@/components/app-shell";
import { IdleLogout } from "@/components/idle-logout";
import { LiveNotifications } from "@/components/live-notifications";
import { Pwa } from "@/components/pwa";
import { SubmitGuard } from "@/components/submit-guard";
import { MENU_COOKIE, STYLE_COOKIE, TONE_COOKIE, readStyle, readTone, type NavItem } from "@/lib/menu";
import { ROLE_LABELS, canEdit, canView, getDisplayName, requireUser, type Module } from "@/lib/auth";
import { seesFollowUp } from "@/lib/follow-up";
import { canManageAnnouncements } from "@/lib/announcements";
import { attendanceScope } from "@/lib/children";
import { leadsDepartment } from "@/lib/posts";
import { pledgesToRemind } from "@/lib/pledges";

// Données toujours lues à la demande : jamais de page figée au moment du build.
export const dynamic = "force-dynamic";

// Adresse du site public (modifiable par variable d'environnement le jour où
// un nom de domaine propre sera branché).
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ccr-famille-public.vercel.app";

const NAV: (Omit<NavItem, "count"> & { module?: Module })[] = [
  { group: "Essentiel", href: "/tableau-de-bord", label: "Tableau de bord", icon: "home" },
  { group: "Essentiel", href: "/mes-taches", label: "Mes tâches", icon: "calendar" },
  { group: "Essentiel", href: "/membres", label: "Membres", icon: "users", module: "membres" },
  { group: "Essentiel", href: "/statistiques", label: "Statistiques", icon: "chart", module: "membres" },
  { group: "Essentiel", href: "/presences", label: "Présences", icon: "check", module: "presences" },
  { group: "Essentiel", href: "/departements", label: "Départements", icon: "layers", module: "departements" },
  { group: "Essentiel", href: "/suivi", label: "Suivi", icon: "heart", module: "suivi" },
  { group: "Communauté", href: "/badges", label: "Badges", icon: "key" },
  { group: "Communauté", href: "/anniversaires", label: "Anniversaires", icon: "cake" },
  { group: "Communauté", href: "/collecte", label: "Collecte", icon: "coins", module: "collecte" },
  { group: "Communauté", href: "/cms", label: "Actualités", icon: "megaphone", module: "actualites" },
  { group: "Communauté", href: "/annonces", label: "Annonces WhatsApp", icon: "bell" },
  { group: "Communauté", href: "/certificats", label: "Certificats", icon: "check", module: "actualites" },
  { group: "Gestion", href: "/fiches", label: "Fiches à valider", icon: "inbox", module: "fiches" },
  { group: "Gestion", href: "/messages", label: "Messages du site", icon: "megaphone", module: "messages" },
  { group: "Gestion", href: "/taches", label: "Tâches des responsables", icon: "list", module: "taches" },
  { group: "Gestion", href: "/besoins", label: "États de besoin", icon: "list", module: "besoins" },
  { group: "Gestion", href: "/accompagnement-social/demandes", label: "Accompagnement social", icon: "heart", module: "social" },
  { group: "Gestion", href: "/dossiers-sejour", label: "Cartes de séjour", icon: "card", module: "sejour" },
  { group: "Gestion", href: "/utilisateurs", label: "Accès et rôles", icon: "key", module: "utilisateurs" },
  { group: "Gestion", href: "/utilisateurs/connexions", label: "Connexions", icon: "activity", module: "utilisateurs" },
  { group: "Mon compte", href: "/securite", label: "Face ID et sécurité", icon: "shield" },
];

// Coquille du tableau de bord : le menu ne montre que les rubriques que le
// rôle de la personne connectée peut ouvrir.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // Tous les compteurs du menu en parallèle (cette mise en page s'exécute à
  // chaque page ouverte).
  const [pendingFiches, myTasks, myReminders, supportRequests, siteMessages, needsToDecide, name, suivi, annonces, annoncesDues, myBadges, presences, leads] = await Promise.all([
    canView(user.role, "fiches") ? prisma.memberSubmission.count({ where: { status: "PENDING" } }) : 0,
    prisma.task.count({ where: { assigneeId: user.id, doneAt: null } }),
    user.role === "TREASURER" ? pledgesToRemind().then((l) => l.length) : 0,
    canView(user.role, "social") ? prisma.supportRequest.count({ where: { status: "NEW" } }) : 0,
    canView(user.role, "messages") ? prisma.contactMessage.count({ where: { status: "NEW" } }) : 0,
    canEdit(user.role, "besoins") ? prisma.needsStatement.count({ where: { status: "SUBMITTED" } }) : 0,
    getDisplayName(user),
    seesFollowUp(user),
    canManageAnnouncements(user),
    prisma.announcement.count({ where: { status: "REMINDED" } }).catch(() => 0),
    // Badges : ceux qui servent dans un département (dont les responsables).
    prisma.departmentMembership.count({ where: { member: { user: { id: user.id } } } }).catch(() => 0),
    attendanceScope(user),
    leadsDepartment(user.id),
  ]);

  const items: NavItem[] = NAV.filter((n) =>
    n.href === "/annonces"
      ? annonces
      : n.href === "/badges"
      ? myBadges > 0 || canEdit(user.role, "departements")
      : n.href === "/presences"
      ? presences.view
      : n.module === "departements" || n.module === "besoins"
      ? canView(user.role, n.module) || leads
      : n.module === "suivi"
      ? suivi
      : n.href === "/utilisateurs/connexions"
        ? canEdit(user.role, "utilisateurs")
        : n.href === "/certificats"
        ? canEdit(user.role, "actualites")
        : !n.module || canView(user.role, n.module),
  ).map(
    ({ module, ...n }) => ({
      ...n,
      count:
        module === "fiches"
          ? pendingFiches
          : module === "social"
            ? supportRequests
            : module === "messages"
              ? siteMessages
            : module === "besoins"
              ? needsToDecide
            : n.href === "/annonces"
              ? annoncesDues
            : n.href === "/mes-taches"
              ? myTasks + myReminders
              : undefined,
    }),
  );
  const jar = await cookies();
  const menu = {
    style: readStyle(jar.get(STYLE_COOKIE)?.value),
    tone: readTone(jar.get(TONE_COOKIE)?.value),
    collapsed: jar.get(MENU_COOKIE)?.value === "reduit",
  };

  return (
    <div data-shell className="relative min-h-screen print:bg-white">
      {/* Fond : halos flous des couleurs du logo, derrière le verre. */}
      <div aria-hidden="true" className="ccr-ambient print:hidden">
        <span className="a1" />
        <span className="a2" />
        <span className="a3" />
        <span className="a4" />
      </div>
      <IdleLogout />
      <Pwa offerInstall />
      <WelcomeSplash name={name.first} />
      <LiveNotifications />
      <Suspense>
        <SubmitGuard />
      </Suspense>
      <AppShell items={items} person={{ name: name.full, role: ROLE_LABELS[user.role], email: user.email, initials: name.initials }} siteUrl={SITE_URL} initial={menu}>
        {children}
      </AppShell>
    </div>
  );
}
