import { prisma, type AuthEventType } from "@ccr/database";
import { AutoRefresh } from "@/components/auto-refresh";
import { Icon } from "@/components/icons";
import { Badge, Card, PageHeader } from "@/components/ui";
import { requireAccess } from "@/lib/auth";
import { fullName } from "@/lib/labels";

const TYPES: Record<AuthEventType, { label: string; tone: "gold" | "sky" | "magenta" | "neutral" | "orange" }> = {
  LOGIN: { label: "Connexion", tone: "sky" },
  LOGOUT: { label: "Déconnexion", tone: "neutral" },
  LINK_SENT: { label: "Code demandé", tone: "gold" },
  LINK_REFUSED: { label: "Adresse sans accès", tone: "magenta" },
  LOGIN_FAILED: { label: "Mot de passe refusé", tone: "orange" },
  CODE_FAILED: { label: "Code de connexion faux", tone: "orange" },
  RATE_LIMITED: { label: "Trop de tentatives (bloqué)", tone: "magenta" },
  ACCESS_DENIED: { label: "Page refusée (droits)", tone: "neutral" },
};

const SUSPECT: AuthEventType[] = ["LOGIN_FAILED", "CODE_FAILED", "LINK_REFUSED", "RATE_LIMITED", "ACCESS_DENIED"];

const countries = new Intl.DisplayNames(["fr"], { type: "region" });

function place(e: { city: string | null; country: string | null }) {
  const country = e.country ? (() => { try { return countries.of(e.country) ?? e.country; } catch { return e.country; } })() : null;
  return [e.city, country].filter(Boolean).join(", ") || "Lieu inconnu";
}

function initials(name: string) {
  return name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

// Journal des connexions (super administrateur) : qui est en ligne, d'où
// (lieu approximatif déduit de l'adresse IP), avec quel appareil, et
// l'historique de toutes les connexions.
export default async function ConnexionsPage({
  searchParams,
}: {
  searchParams: Promise<{ personne?: string; type?: string }>;
}) {
  await requireAccess("utilisateurs", "edit");
  const { personne, type } = await searchParams;
  const typeFilter = type && Object.hasOwn(TYPES, type) ? (type as AuthEventType) : undefined;

  const [activity, events, last24h, suspects] = await Promise.all([
    prisma.user.findMany({
      orderBy: { lastSeenAt: { sort: "desc", nulls: "last" } },
      include: {
        member: { select: { firstName: true, lastName: true } },
        authEvents: { where: { type: "LOGOUT" }, orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
      },
    }),
    prisma.authEvent.findMany({
      where: { ...(personne ? { email: personne } : {}), ...(typeFilter ? { type: typeFilter } : {}) },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { user: { include: { member: { select: { firstName: true, lastName: true } } } } },
    }),
    prisma.authEvent.groupBy({ by: ["type"], where: { createdAt: { gte: new Date(Date.now() - 86400000) } }, _count: true }),
    // Activités suspectes des 7 derniers jours, regroupées par adresse IP et motif.
    prisma.authEvent.groupBy({
      by: ["ip", "type", "country", "city"],
      where: { type: { in: SUSPECT }, createdAt: { gte: new Date(Date.now() - 7 * 86400000) } },
      _count: true,
      _max: { createdAt: true },
      orderBy: { _count: { ip: "desc" } },
      take: 30,
    }),
  ]);
  const count = (t: AuthEventType) => last24h.find((g) => g.type === t)?._count ?? 0;
  const when = (d: Date) =>
    d.toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" });
  const now = Date.now();
  // En ligne : une page de l'intranet vue dans les 5 dernières minutes.
  const online = (d: Date | null) => !!d && now - d.getTime() < 5 * 60000;
  const since = (d: Date) => {
    const min = Math.round((now - d.getTime()) / 60000);
    if (min < 1) return "à l'instant";
    if (min < 60) return `il y a ${min} min`;
    const h = Math.round(min / 60);
    return h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`;
  };
  const enLigne = activity.filter((u) => online(u.lastSeenAt)).length;
  const select = "w-full rounded-2xl border border-ccr-ink/10 bg-white px-3 py-2.5 text-base md:w-auto md:text-sm";

  return (
    <>
      <PageHeader
        title="Connexions"
        subtitle="Qui se connecte, quand, d'où (lieu approximatif déduit de l'adresse IP) et avec quel appareil. Conservé douze mois."
        back={{ href: "/utilisateurs", label: "Accès et rôles" }}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "En ligne maintenant", value: enLigne, cls: "from-ccr-sky/20 to-ccr-blue/10 text-ccr-blue" },
          { label: "Connexions (24 h)", value: count("LOGIN"), cls: "from-ccr-blue/15 to-ccr-blue/5 text-ccr-blue" },
          { label: "Déconnexions (24 h)", value: count("LOGOUT"), cls: "from-ccr-ink/10 to-ccr-ink/5 text-ccr-ink" },
          { label: "Refusées (24 h)", value: count("LINK_REFUSED") + count("LOGIN_FAILED"), cls: "from-ccr-pink/20 to-ccr-magenta/10 text-ccr-magenta" },
        ].map((s) => (
          <div key={s.label} className={`rounded-3xl bg-gradient-to-br p-4 ${s.cls}`}>
            <p className="font-display text-3xl font-black">{s.value}</p>
            <p className="mt-1 text-xs font-semibold text-ccr-ink/70">{s.label}</p>
          </div>
        ))}
      </div>

      <section className="mb-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold">Comptes et dernière activité</h2>
          <AutoRefresh seconds={30} />
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {activity.map((u) => {
            const on = online(u.lastSeenAt);
            const name = u.member ? fullName(u.member) : u.email;
            const logout = u.authEvents[0]?.createdAt;
            return (
              <Card key={u.id} className={on ? "ring-2 ring-ccr-sky/40" : ""}>
                <div className="flex items-start gap-3">
                  <span className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${on ? "bg-gradient-to-br from-ccr-sky to-ccr-blue text-white" : "bg-ccr-ink/5 text-ccr-ink/70"}`}>
                    {initials(name)}
                    {on ? <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-ccr-sky" /> : null}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{name}</p>
                    <p className="truncate text-xs text-ccr-ink/70">{u.email}</p>
                    <p className={`mt-1 text-xs font-semibold ${on ? "text-ccr-blue" : "text-ccr-ink/65"}`}>
                      {on ? "En ligne" : u.lastSeenAt ? `Vu ${since(u.lastSeenAt)}` : "Jamais connecté"}
                    </p>
                  </div>
                </div>
                {u.lastSeenAt ? (
                  <dl className="mt-4 space-y-2 border-t border-ccr-ink/5 pt-3 text-sm">
                    <div className="flex items-start gap-2">
                      <Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-ccr-magenta" />
                      <dd className="min-w-0">
                        {place({ city: u.lastSeenCity, country: u.lastSeenCountry })}
                        {u.lastSeenIp ? <span className="ml-2 rounded-full bg-ccr-ink/5 px-2 py-0.5 font-mono text-[11px] text-ccr-ink/70">{u.lastSeenIp}</span> : null}
                      </dd>
                    </div>
                    <div className="flex items-start gap-2">
                      <Icon name="device" className="mt-0.5 h-4 w-4 shrink-0 text-ccr-blue" />
                      <dd>{u.lastSeenDevice ?? "Appareil inconnu"}</dd>
                    </div>
                    <div className="flex items-start gap-2">
                      <Icon name="clock" className="mt-0.5 h-4 w-4 shrink-0 text-ccr-orange" />
                      <dd className="text-ccr-ink/70">
                        Activité : {when(u.lastSeenAt)}
                        {u.lastLoginAt ? <span className="block text-xs text-ccr-ink/70">Connexion : {when(u.lastLoginAt)}{logout ? `, déconnexion : ${when(logout)}` : ""}</span> : null}
                      </dd>
                    </div>
                  </dl>
                ) : null}
              </Card>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-ccr-ink/70">
          « En ligne » : une page ouverte dans les 5 dernières minutes. Le lieu est déduit de l&rsquo;adresse IP : c&rsquo;est la ville de l&rsquo;opérateur, pas une adresse exacte.
        </p>
      </section>

      <section id="securite" className="mb-10 scroll-mt-24">
        <h2 className="mb-1 font-display text-xl font-bold">Sécurité : activités suspectes (7 jours)</h2>
        <p className="mb-3 text-sm text-ccr-ink/70">Mots de passe ou codes refusés, adresses sans accès, blocages pour trop de tentatives, pages refusées. Au-delà de la limite, la personne est bloquée et le super administrateur reçoit une notification.</p>
        {suspects.length ? (
          <ul className="overflow-hidden rounded-3xl border border-ccr-ink/5 bg-white divide-y divide-ccr-ink/5">
            {suspects.map((g, i) => (
              <li key={i} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${g._count >= 5 ? "bg-ccr-magenta text-white" : "bg-ccr-cream"}`}>{g._count}×</span>
                <span className="font-semibold">{TYPES[g.type].label}</span>
                <span className="text-ccr-ink/70">{place(g)} · IP {g.ip ?? "inconnue"}</span>
                <span className="ml-auto text-xs text-ccr-ink/65">dernière : {g._max.createdAt ? when(g._max.createdAt) : ""}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-3xl bg-white p-5 text-sm text-ccr-ink/70">Rien à signaler cette semaine.</p>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-xl font-bold">Historique</h2>
        <form className="mb-4 flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:gap-3">
          <select name="personne" defaultValue={personne ?? ""} className={select} aria-label="Personne">
            <option value="">Toutes les personnes</option>
            {activity.map((u) => (
              <option key={u.email} value={u.email}>{u.member ? fullName(u.member) : u.email}</option>
            ))}
          </select>
          <select name="type" defaultValue={typeFilter ?? ""} className={select} aria-label="Événement">
            <option value="">Tous les événements</option>
            {Object.entries(TYPES).map(([v, t]) => (
              <option key={v} value={v}>{t.label}</option>
            ))}
          </select>
          <button type="submit" className="rounded-full bg-ccr-ink px-5 py-2.5 text-sm font-semibold text-ccr-cream hover:bg-ccr-ink/85">Filtrer</button>
        </form>

        {events.length === 0 ? (
          <Card>
            <p className="text-sm text-ccr-ink/70">Aucun événement pour ce filtre.</p>
          </Card>
        ) : (
          <ul className="overflow-hidden rounded-3xl border border-ccr-ink/5 bg-white">
            {events.map((e, i) => (
              <li key={e.id} className={`grid gap-x-4 gap-y-1 px-4 py-3 md:grid-cols-[9rem_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] md:items-center ${i ? "border-t border-ccr-ink/5" : ""}`}>
                <div className="flex items-center justify-between gap-2 md:block">
                  <Badge tone={TYPES[e.type].tone}>{TYPES[e.type].label}</Badge>
                  <span className="text-xs text-ccr-ink/70 md:mt-1 md:block">{when(e.createdAt)}</span>
                </div>
                <p className="min-w-0 truncate text-sm font-semibold">
                  {e.user?.member ? fullName(e.user.member) : e.email}
                </p>
                <p className="flex min-w-0 items-center gap-1.5 text-sm text-ccr-ink/70">
                  <Icon name="pin" className="h-3.5 w-3.5 shrink-0 text-ccr-magenta" />
                  <span className="truncate">{place(e)}</span>
                  {e.ip ? <span className="shrink-0 rounded-full bg-ccr-ink/5 px-2 py-0.5 font-mono text-[11px] text-ccr-ink/70">{e.ip}</span> : null}
                </p>
                <p className="flex min-w-0 items-center gap-1.5 text-sm text-ccr-ink/70" title={e.userAgent ?? undefined}>
                  <Icon name="device" className="h-3.5 w-3.5 shrink-0 text-ccr-blue" />
                  <span className="truncate">{e.device ?? "Appareil inconnu"}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
