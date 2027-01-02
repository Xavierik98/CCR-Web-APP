import { prisma, type Role } from "@ccr/database";
import Link from "next/link";
import { cookies } from "next/headers";
import { ShareLink } from "@/components/share-link";
import { PASSWORD_LINK_COOKIE } from "@/lib/login-step";
import { Button, ButtonLink, Card, Field, Input, Notice, PageHeader, Select, Table } from "@/components/ui";
import { ASSIGNABLE_ROLES, ASSIGNABLE_ROLE_LABELS, ROLE_DESCRIPTIONS, ROLE_LABELS, requireAccess } from "@/lib/auth";
import { formatDate, fullName } from "@/lib/labels";
import { deleteUser, openProtocolAccess, openProtocolAccessAll, saveLeaderAccess, saveUser, sendPasswordLink, setTemporaryPassword } from "./actions";
import { LEAD_ROLE, levelOf, protocolTeam } from "@/lib/posts";
import { SubmitButton } from "@/components/submit-button";
import { authAccounts, type AuthInfo } from "@/lib/auth-accounts";

// Rôle proposé selon la fonction du responsable (modifiable avant d'enregistrer).
// État réel de l'accès : droit donné, mot de passe choisi, dernière connexion.
function AccessStatus({ email, accounts }: { email: string | null; accounts: Map<string, AuthInfo> | null }) {
  if (!email) return <span className="text-ccr-magenta">Pas encore de compte</span>;
  if (!accounts) return <span className="font-semibold text-ccr-blue">Compte ouvert</span>;
  const a = accounts.get(email.toLowerCase());
  if (a?.lastSignIn) {
    const d = new Date(a.lastSignIn).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" });
    return <span className="font-semibold text-ccr-blue">Connecté le {d}</span>;
  }
  return (
    <span className="block">
      <span className="font-semibold text-ccr-gold-deep">Mot de passe pas encore choisi</span>
      <form action={sendPasswordLink} className="mt-1">
        <input type="hidden" name="email" value={email} />
        <button type="submit" className="font-semibold text-ccr-blue hover:underline">Préparer son lien</button>
      </form>
    </span>
  );
}

function suggestedRole(functions: string[], deptRoles: string[], title: string | null): Role {
  const all = [...functions, ...deptRoles].join(" ").toLowerCase();
  if (all.includes("pasteur") || title === "Pasteur" || title === "Apôtre") return "PASTOR";
  if (all.includes("trésorerie") || all.includes("tresorerie") || all.includes("finance")) return "TREASURER";
  if (all.includes("jeunesse")) return "YOUTH_LEADER";
  if (all.includes("social")) return "SOCIAL_SUPPORT";
  return "DEPARTMENT_LEADER";
}

// Module Utilisateurs et rôles (section 3) : le super administrateur donne,
// change ou révoque l'accès de chacun. Une adresse ajoutée ici peut ensuite
// recevoir son lien de connexion.
export default async function UtilisateursPage({
  searchParams,
}: {
  searchParams: Promise<{ enregistre?: string; revoque?: string; erreur?: string; mdp?: string; lien?: string; detail?: string; ouvert?: string; protocole?: string }>;
}) {
  const me = await requireAccess("utilisateurs");
  const { enregistre, revoque, erreur, mdp, lien, detail, ouvert, protocole } = await searchParams;
  // Lien de réinitialisation préparé à l'instant (cookie de 5 minutes).
  let prepared: { email: string; link: string } | null = null;
  if (lien) {
    try {
      prepared = JSON.parse((await cookies()).get(PASSWORD_LINK_COOKIE)?.value ?? "null");
    } catch {
      prepared = null;
    }
  }
  const [users, membersWithEmail, leaders, accounts, team] = await Promise.all([
    prisma.user.findMany({ orderBy: [{ role: "asc" }, { email: "asc" }], include: { member: true } }),
    prisma.member.findMany({
      where: { email: { not: null }, membershipStatus: "ACTIVE" },
      orderBy: { firstName: "asc" },
      select: { id: true, firstName: true, lastName: true, email: true },
    }),
    // Responsables : fonction de communauté de responsabilité, titre de pasteur,
    // ou responsable d'un département.
    prisma.member.findMany({
      where: {
        membershipStatus: "ACTIVE",
        OR: [
          { title: { in: ["Pasteur", "Apôtre"] } },
          { functions: { hasSome: ["Pasteur principal", "Assistant pasteur", "Responsable de la jeunesse", "Responsable de la trésorerie", "Responsable de département", "Responsable des chantres (Glad)"] } },
          { memberships: { some: LEAD_ROLE } },
        ],
      },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      include: { user: true, memberships: { include: { department: { select: { name: true } } } } },
    }),
    // Comptes de connexion : a-t-il choisi son mot de passe, s'est-il connecté ?
    authAccounts().catch(() => null),
    protocolTeam(),
  ]);
  const sansEmail = leaders.filter((l) => !l.email && !l.user).length;
  const sansTel = leaders.filter((l) => !l.phone).length;
  const ready = team.filter((t) => !t.member.user && t.member.email).length;
  const withoutEmail = team.filter((t) => !t.member.user && !t.member.email).length;
  const withAccess = new Set(users.map((u) => u.email));
  const candidates = membersWithEmail.filter((m) => m.email && !withAccess.has(m.email.toLowerCase()));

  return (
    <>
      <PageHeader
        title="Utilisateurs et rôles"
        subtitle="Seul le super administrateur attribue et révoque les accès."
        action={<ButtonLink href="/utilisateurs/connexions">Journal des connexions</ButtonLink>}
      />
      {enregistre ? <Notice>Accès enregistré.</Notice> : null}
      {protocole !== undefined ? (
        <Notice>{Number(protocole) ? `${Number(protocole)} accès ouvert(s) pour le protocole. Préparez maintenant le lien de chacun, ci-dessous, et envoyez-le.` : "Aucun accès à ouvrir : il manque les adresses e-mail."}</Notice>
      ) : null}
      {revoque ? <Notice>Accès révoqué.</Notice> : null}
      {mdp ? <Notice>Mot de passe provisoire enregistré : transmettez-le à la personne, elle pourra le changer avec « Mot de passe oublié ».</Notice> : null}
      {prepared ? (
        <Card className="mb-6 border-ccr-gold/40">
          <h2 className="font-display text-lg font-bold">
            {ouvert ? `Accès ouvert : envoyez ce lien à ${prepared.email}` : `Lien pour choisir le mot de passe de ${prepared.email}`}
          </h2>
          <p className="mt-1 text-sm text-ccr-ink/65">
            Envoyez-le à la personne (WhatsApp ou autre). Il ouvre la page de choix du mot de passe, sur n&rsquo;importe quel appareil, et ne sert qu&rsquo;une fois. Il n&rsquo;est plus affiché ici dans quelques minutes.
          </p>
          <div className="mt-3">
            <ShareLink url={prepared.link} message="Bonjour, voici le lien pour choisir votre mot de passe de l'intranet CCR Casablanca :" />
          </div>
        </Card>
      ) : lien ? (
        <Notice tone="magenta">Le lien a expiré de cette page : préparez-en un nouveau.</Notice>
      ) : null}
      {erreur === "mdp" ? <Notice tone="magenta">{detail ?? "Mot de passe refusé."}</Notice> : null}
      {erreur === "service" ? <Notice tone="magenta">Opération impossible pour le moment (service d&rsquo;authentification).</Notice> : null}
      {erreur === "trop" ? <Notice tone="magenta">Trop d&rsquo;e-mails envoyés en peu de temps : réessayez dans quelques minutes.</Notice> : null}
      {erreur === "telephone" ? <Notice tone="magenta">Le téléphone du responsable est obligatoire (ex. : +212 6XX XX XX XX).</Notice> : null}
      {erreur === "pris" ? <Notice tone="magenta">Cette adresse est déjà liée au compte d&rsquo;une autre personne.</Notice> : null}
      {erreur === "soi" ? <Notice tone="magenta">Vous ne pouvez pas retirer votre propre accès de super administrateur.</Notice> : null}

      <section id="responsables" className="mb-8 scroll-mt-6">
        <h2 className="font-display text-xl font-bold">Responsables : e-mail et accès</h2>
        <p className="mt-1 text-sm text-ccr-ink/70">
          E-mail et téléphone obligatoires pour chaque responsable, qui reçoit un accès avec le rôle de sa fonction.{" "}
          {sansEmail || sansTel ? `Manquants : ${sansEmail} e-mail(s), ${sansTel} téléphone(s).` : "Tous les responsables ont leur e-mail et leur téléphone."}
        </p>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-ccr-ink/[0.06] bg-white">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-ccr-ink/70">
              <tr>
                <th className="px-4 py-3">Responsable</th>
                <th className="px-4 py-3">E-mail</th>
                <th className="px-4 py-3">Téléphone</th>
                <th className="px-4 py-3">Rôle</th>
                <th className="px-4 py-3">Accès</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ccr-ink/5">
              {leaders.map((l) => {
                const depts = l.memberships.filter((m) => levelOf(m.role) === "lead");
                const formId = `resp-${l.id}`;
                return (
                  <tr key={l.id} className={(!l.email && !l.user) || !l.phone ? "bg-ccr-magenta/[0.03]" : ""}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{fullName(l)}</p>
                      <p className="text-xs text-ccr-ink/70">
                        {[...l.functions, ...depts.map((d) => `${d.role} (${d.department.name})`)].join(", ") || l.title}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <form id={formId} action={saveLeaderAccess}>
                        <input type="hidden" name="memberId" value={l.id} />
                      </form>
                      <Input aria-label="Adresse e-mail" form={formId} name="email" type="email" defaultValue={l.user?.email ?? l.email ?? ""} placeholder="adresse@exemple.com" className="mt-0 min-w-[220px]" required />
                    </td>
                    <td className="px-4 py-3">
                      <Input aria-label="Téléphone" form={formId} name="phone" type="tel" defaultValue={l.phone ?? ""} placeholder="+212 6XX XX XX XX" className="mt-0 min-w-[150px]" required />
                    </td>
                    <td className="px-4 py-3">
                      <Select aria-label="Rôle" form={formId} name="role" defaultValue={l.user?.role ?? suggestedRole(l.functions, depts.map((d) => d.role ?? ""), l.title)} options={ASSIGNABLE_ROLE_LABELS} className="mt-0" />
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <AccessStatus email={l.user?.email ?? null} accounts={accounts} />
                      {l.user && l.email && l.email.toLowerCase() !== l.user.email ? (
                        <span className="mt-1 block text-ccr-magenta">Attention : sa fiche indique {l.email}</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <Button form={formId} type="submit" variant="secondary">{l.user ? "Mettre à jour" : "Ouvrir l'accès"}</Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {team.length ? (
        <section id="protocole" className="mb-8 scroll-mt-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0 max-w-2xl">
              <h2 className="font-display text-xl font-bold">Protocole : accès aux présences</h2>
              <p className="mt-1 text-sm text-ccr-ink/70">
                Chaque membre du protocole pointe les présences avec son propre compte. Ses droits suivent son poste : changez-le dans le département, l&rsquo;accès change aussitôt.
                {withoutEmail ? ` Il manque ${withoutEmail} e-mail(s).` : ""}
              </p>
            </div>
            {ready ? (
              <form action={openProtocolAccessAll}>
                <SubmitButton pendingLabel="Ouverture…" className="rounded-full bg-ccr-gold px-5 py-2.5 text-sm font-semibold text-ccr-ink hover:bg-ccr-gold-light">Ouvrir {ready} accès d&rsquo;un coup</SubmitButton>
              </form>
            ) : null}
          </div>
          <ul className="mt-3 divide-y divide-ccr-ink/5 overflow-hidden rounded-2xl border border-ccr-ink/[0.06] bg-white">
            {team.map((t) => (
              <li key={t.member.id} className="grid items-center gap-x-4 gap-y-2 px-4 py-3 text-sm md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_minmax(0,1.4fr)]">
                <div>
                  <p className="font-semibold">{fullName(t.member)}</p>
                  <p className="text-xs text-ccr-ink/70">{t.role ?? "Membre"}</p>
                </div>
                <p className="text-xs text-ccr-ink/70">{t.level === "member" ? "Pointe les présences, ajoute les nouveaux venus" : "Gère les présences : pointage, statistiques, rapports"}</p>
                {t.member.user ? (
                  <div className="text-xs md:text-right">
                    <p className="truncate text-ccr-ink/70">{t.member.user.email}</p>
                    <AccessStatus email={t.member.user.email} accounts={accounts} />
                  </div>
                ) : (
                  <form action={openProtocolAccess} className="flex gap-2">
                    <input type="hidden" name="memberId" value={t.member.id} />
                    <Input aria-label={`E-mail de ${fullName(t.member)}`} name="email" type="email" required defaultValue={t.member.email ?? ""} placeholder="adresse@exemple.com" className="mt-0 min-w-0 flex-1" />
                    <Button type="submit" variant="secondary" className="shrink-0">Ouvrir l&rsquo;accès</Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Table head={["Personne", "Rôle", "Dernière activité", ""]}>
          {users.map((u) => (
            <tr key={u.id}>
              <td className="px-4 py-3">
                <p className="font-semibold">{u.member ? fullName(u.member) : u.email}</p>
                {u.member ? <p className="text-xs text-ccr-ink/70">{u.email}</p> : null}
                <div className="mt-1 text-xs">
                  <AccessStatus email={u.email} accounts={accounts} />
                </div>
              </td>
              <td className="px-4 py-3">
                <form action={saveUser} className="flex gap-2">
                  <input type="hidden" name="email" value={u.email} />
                  <Select aria-label="Rôle" name="role" defaultValue={u.role} options={ASSIGNABLE_ROLE_LABELS} className="mt-0" />
                  <Button type="submit" variant="secondary">OK</Button>
                </form>
              </td>
              <td className="px-4 py-3 text-ccr-ink/70">
                {u.lastSeenAt ?? u.lastLoginAt
                  ? (u.lastSeenAt ?? u.lastLoginAt)!.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Casablanca" })
                  : "Pas encore d'activité"}
              </td>
              <td className="px-4 py-3">
                <details className="mb-1">
                  <summary className="cursor-pointer whitespace-nowrap text-xs font-semibold text-ccr-ink/70 hover:text-ccr-ink">Mot de passe</summary>
                  <div className="mt-2 w-56 space-y-2 rounded-xl border border-ccr-ink/10 bg-white p-3">
                    <form action={sendPasswordLink}>
                      <input type="hidden" name="email" value={u.email} />
                      <button type="submit" className="text-xs font-semibold text-ccr-blue hover:underline">Préparer un lien de réinitialisation</button>
                    </form>
                    <form action={setTemporaryPassword} className="space-y-1.5">
                      <input type="hidden" name="email" value={u.email} />
                      <input aria-label="Mot de passe provisoire" name="password" type="text" minLength={12} maxLength={128} required placeholder="12 car., Maj, min, chiffre, spécial" autoComplete="off" className="w-full rounded-lg border border-ccr-ink/15 px-2 py-1.5 text-xs" />
                      <button type="submit" className="text-xs font-semibold text-ccr-ink hover:underline">Définir ce mot de passe</button>
                    </form>
                  </div>
                </details>
                {u.email !== me.email ? (
                  <form action={deleteUser}>
                    <input type="hidden" name="email" value={u.email} />
                    <button type="submit" className="text-xs font-semibold text-ccr-magenta hover:underline">
                      Révoquer
                    </button>
                  </form>
                ) : null}
              </td>
            </tr>
          ))}
        </Table>

        <div className="space-y-6">
          <Card>
            <h2 className="font-display text-lg font-bold">Donner un accès à un membre</h2>
            <p className="mt-1 text-xs text-ccr-ink/70">
              Membres actifs ayant un e-mail et pas encore d&rsquo;accès.
            </p>
            <form action={saveUser} className="mt-4 space-y-4">
              <Select aria-label="Membre" name="memberId" empty="Choisir un membre…" options={candidates.map((m) => [m.id, fullName(m)])} required />
              <Select aria-label="Rôle" name="role" defaultValue="READ_ONLY" options={ASSIGNABLE_ROLE_LABELS} />
              <Button type="submit">Attribuer</Button>
            </form>
          </Card>

          <Card>
            <h2 className="font-display text-lg font-bold">Ou par adresse e-mail</h2>
            <form action={saveUser} className="mt-4 space-y-4">
              <Field label="Adresse e-mail">
                <Input name="email" type="email" required />
              </Field>
              <Field label="Rôle">
                <Select name="role" defaultValue="READ_ONLY" options={ASSIGNABLE_ROLE_LABELS} />
              </Field>
              <Button type="submit">Ajouter</Button>
            </form>
          </Card>

          <Card>
            <h2 className="font-display text-lg font-bold">Ce que permet chaque rôle</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {ASSIGNABLE_ROLES.map((r) => (
                <div key={r}>
                  <dt className="font-semibold">{ROLE_LABELS[r]}</dt>
                  <dd className="text-ccr-ink/70">{ROLE_DESCRIPTIONS[r]}</dd>
                </div>
              ))}
            </dl>
            <Link href="/membres" className="mt-4 inline-block text-sm font-semibold text-ccr-magenta hover:underline">
              Un rôle se donne aussi depuis la fiche d&rsquo;un membre &rarr;
            </Link>
          </Card>
        </div>
      </div>
    </>
  );
}
