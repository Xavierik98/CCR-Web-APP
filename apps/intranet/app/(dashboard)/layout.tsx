import { prisma } from "@ccr/database";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { IdleLogout } from "@/components/idle-logout";
import { LiveNotifications } from "@/components/live-notifications";
import { MobileHeader } from "@/components/mobile-header";
import { SidebarNav, type NavItem } from "@/components/sidebar-nav";
import { TopBar } from "@/components/top-bar";
import { ROLE_LABELS, canEdit, canView, getDisplayName, requireUser, type Module } from "@/lib/auth";
import { seesFollowUp } from "@/lib/follow-up";
import { canManageAnnouncements } from "@/lib/announcements";
import { isChildrenKeeper } from "@/lib/children";
import { pledgesToRemind } from "@/lib/pledges";
import { signOut } from "../(auth)/login/actions";

// Données toujours lues à la demande : jamais de page figée au moment du build.
export const dynamic = "force-dynamic";

// Adresse du site public (modifiable par variable d'environnement le jour où
// un nom de domaine propre sera branché).
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ccr-famille-public.vercel.app";

const NAV: (Omit<NavItem, "count"> & { module?: Module })[] = [
  { href: "/tableau-de-bord", label: "Tableau de bord", icon: "home" },
  { href: "/mes-taches", label: "Mes tâches", icon: "calendar" },
  { href: "/membres", label: "Membres", icon: "users", module: "membres" },
  { href: "/presences", label: "Présences", icon: "check", module: "presences" },
  { href: "/departements", label: "Départements", icon: "layers", module: "departements" },
  { href: "/suivi", label: "Suivi", icon: "heart", module: "suivi" },
  { href: "/badges", label: "Badges", icon: "key" },
  { href: "/anniversaires", label: "Anniversaires", icon: "cake" },
  { href: "/collecte", label: "Collecte", icon: "coins", module: "collecte" },
  { href: "/cms", label: "Actualités", icon: "megaphone", module: "actualites" },
  { href: "/annonces", label: "Annonces WhatsApp", icon: "bell" },
  { href: "/certificats", label: "Certificats", icon: "check", module: "actualites" },
  { href: "/fiches", label: "Fiches à valider", icon: "inbox", module: "fiches" },
  { href: "/messages", label: "Messages du site", icon: "megaphone", module: "messages" },
  { href: "/taches", label: "Tâches des responsables", icon: "list", module: "taches" },
  { href: "/besoins", label: "États de besoin", icon: "list", module: "besoins" },
  { href: "/accompagnement-social/demandes", label: "Accompagnement social", icon: "heart", module: "social" },
  { href: "/dossiers-sejour", label: "Dossiers de séjour", icon: "inbox", module: "sejour" },
  { href: "/utilisateurs", label: "Accès et rôles", icon: "key", module: "utilisateurs" },
  { href: "/utilisateurs/connexions", label: "Connexions", icon: "activity", module: "utilisateurs" },
];

// Coquille du tableau de bord : le menu ne montre que les rubriques que le
// rôle de la personne connectée peut ouvrir.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // Tous les compteurs du menu en parallèle (cette mise en page s'exécute à
  // chaque page ouverte).
  const [pendingFiches, myTasks, myReminders, supportRequests, siteMessages, needsToDecide, name, suivi, annonces, annoncesDues, myBadges, childrenKeeper] = await Promise.all([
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
    isChildrenKeeper(user).catch(() => false),
  ]);

  const items: NavItem[] = NAV.filter((n) =>
    n.href === "/annonces"
      ? annonces
      : n.href === "/badges"
      ? myBadges > 0 || canEdit(user.role, "departements")
      : n.href === "/presences"
      ? canView(user.role, "presences") || childrenKeeper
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
  const initials = name.initials;

  return (
    <div className="min-h-screen bg-ccr-cream md:flex print:bg-white">
      <IdleLogout />
      <LiveNotifications />
      <MobileHeader items={items} name={name.full} role={ROLE_LABELS[user.role]} email={user.email} initials={initials} siteUrl={SITE_URL} />
      <aside className="hidden bg-ccr-ink text-ccr-cream print:hidden md:sticky md:top-0 md:flex md:h-screen md:w-[260px] md:shrink-0 md:flex-col">
        <Link
          href="/tableau-de-bord"
          title="Retour au tableau de bord"
          className="mx-3 mb-3 mt-3 flex items-center gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-ccr-cream/10"
        >
          <Image src="/logo-ccr-famille.png" alt="" width={32} height={56} className="h-11 w-auto" />
          <div>
            <p className="font-display text-lg font-bold leading-tight">CCR Casablanca</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ccr-gold-light/80">Espace gestion</p>
          </div>
        </Link>
        {/* Signature : le dégradé des quatre personnages du logo. */}
        <span aria-hidden="true" className="mx-6 mb-4 block h-[3px] rounded-full bg-ccr-spectrum opacity-90" />
        <SidebarNav items={items} />
        <div className="mt-auto border-t border-ccr-cream/10 p-4">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ccr-gold-light to-ccr-orange text-xs font-bold text-ccr-ink">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ccr-cream">{name.full}</p>
              <p className="text-xs leading-tight text-ccr-gold-light">{ROLE_LABELS[user.role]}</p>
              <p className="truncate text-[11px] text-ccr-cream/50">{user.email}</p>
            </div>
            <form action={signOut}>
              <button type="submit" title="Se déconnecter" className="rounded-lg p-1.5 text-ccr-cream/50 hover:bg-ccr-cream/10 hover:text-ccr-cream">
                <Icon name="logout" className="h-4 w-4" />
                <span className="sr-only">Se déconnecter</span>
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-4 md:px-10 md:py-8 print:p-0">
        <TopBar siteUrl={SITE_URL} />
        {children}
      </main>
    </div>
  );
}
