import Link from "next/link";
import { Button, Card, Notice, PageHeader } from "@/components/ui";
import { WA_BUTTON, WhatsAppGlyph } from "@/components/whatsapp-glyph";
import { canEdit } from "@/lib/auth";
import { attendanceScope, requireAttendance } from "@/lib/children";
import { absentees, lastSundayId, monthlyGrowth, protocolRanking, sundayStats } from "@/lib/attendance-stats";
import { waLink } from "@/lib/whatsapp";
import { assignAbsentRelances } from "./actions";

export const dynamic = "force-dynamic";

const monthOf = (day: string) => day.slice(0, 7);
const shiftMonth = (m: string, by: number) => {
  const d = new Date(`${m}-15T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
};
const monthLabel = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
const dayLabel = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;
const avg = (l: { total: number }[]) => (l.length ? Math.round(l.reduce((s, x) => s + x.total, 0) / l.length) : 0);

function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-ccr-ink/65">premier dimanche</span>;
  if (value === 0) return <span className="rounded-full bg-ccr-ink/5 px-2 py-0.5 text-xs font-semibold text-ccr-ink/70">= stable</span>;
  return value > 0 ? (
    <span className="rounded-full bg-ccr-sky/15 px-2 py-0.5 text-xs font-semibold text-ccr-blue">+{value} vs dimanche précédent</span>
  ) : (
    <span className="rounded-full bg-ccr-magenta/10 px-2 py-0.5 text-xs font-semibold text-ccr-magenta">{value} vs dimanche précédent</span>
  );
}

// Statistiques mensuelles des dimanches (comparaison avec le dimanche
// précédent et le mois précédent) et relance des habitués absents.
export default async function StatistiquesPage({ searchParams }: { searchParams: Promise<{ mois?: string; attribue?: string; absents?: string; erreur?: string }> }) {
  const user = await requireAttendance("reports");
  const { mois, attribue, absents: nbAbsents, erreur } = await searchParams;
  const [stats, growth] = await Promise.all([sundayStats(), monthlyGrowth(12)]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" });
  const month = mois && /^\d{4}-\d{2}$/.test(mois) ? mois : monthOf(today);
  const current = stats.filter((s) => monthOf(s.day) === month);
  const previous = stats.filter((s) => monthOf(s.day) === shiftMonth(month, -1));
  const moyenne = avg(current);
  const moyennePrec = avg(previous);
  const evolution = previous.length && moyennePrec ? Math.round(((moyenne - moyennePrec) / moyennePrec) * 100) : null;
  const best = current.reduce<(typeof current)[number] | null>((b, s) => (!b || s.total > b.total ? s : b), null);
  const max = Math.max(1, ...current.map((s) => s.total));
  const lastId = lastSundayId(stats);
  const protocole = await protocolRanking(month);
  const abs = lastId ? await absentees(lastId) : null;
  const canAssign = (await attendanceScope(user)).manage || canEdit(user.role, "suivi");

  return (
    <>
      <PageHeader title="Statistiques de présence" subtitle="Présences, absences et croissance : chaque dimanche comparé au précédent, chaque mois au précédent, et l'évolution sur 12 mois." back={{ href: "/presences", label: "Présences" }} />
      {attribue ? (
        <Notice>
          {Number(attribue) > 0 ? `Relances attribuées : ${nbAbsents} absent(s), réparti(s) entre ${attribue} responsable(s), dans « Mes tâches ».` : "Les relances de ce dimanche étaient déjà attribuées."}
        </Notice>
      ) : null}
      {erreur === "droit" ? <Notice tone="magenta">Votre rôle ne permet pas d&rsquo;attribuer les relances.</Notice> : null}

      <div className="mb-4 flex items-center justify-between gap-3">
        <Link href={`/presences/statistiques?mois=${shiftMonth(month, -1)}`} className="rounded-full border border-ccr-ink/15 bg-white px-4 py-2 text-sm font-semibold hover:border-ccr-ink">&larr; Mois précédent</Link>
        <h2 className="font-display text-xl font-bold first-letter:uppercase">{monthLabel(month)}</h2>
        {month < monthOf(today) ? (
          <Link href={`/presences/statistiques?mois=${shiftMonth(month, 1)}`} className="rounded-full border border-ccr-ink/15 bg-white px-4 py-2 text-sm font-semibold hover:border-ccr-ink">Mois suivant &rarr;</Link>
        ) : (
          <span className="w-[8.5rem]" />
        )}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-3xl bg-gradient-to-br from-ccr-gold-light/30 to-ccr-orange/10 p-4">
          <p className="font-display text-3xl font-black">{moyenne}</p>
          <p className="mt-1 text-xs font-semibold text-ccr-ink/70">Présents en moyenne par dimanche</p>
        </div>
        <div className={`rounded-3xl p-4 ${evolution === null ? "bg-ccr-ink/5" : evolution >= 0 ? "bg-gradient-to-br from-ccr-sky/20 to-ccr-blue/10" : "bg-gradient-to-br from-ccr-pink/20 to-ccr-magenta/10"}`}>
          <p className={`font-display text-3xl font-black ${evolution === null ? "text-ccr-ink/65" : evolution >= 0 ? "text-ccr-blue" : "text-ccr-magenta"}`}>
            {evolution === null ? "–" : `${evolution > 0 ? "+" : ""}${evolution} %`}
          </p>
          <p className="mt-1 text-xs font-semibold text-ccr-ink/70">Par rapport à {monthLabel(shiftMonth(month, -1))} ({moyennePrec} en moyenne)</p>
        </div>
        <div className="rounded-3xl bg-gradient-to-br from-ccr-blue/15 to-ccr-sky/5 p-4">
          <p className="font-display text-3xl font-black text-ccr-blue">{best?.total ?? 0}</p>
          <p className="mt-1 text-xs font-semibold text-ccr-ink/70">Meilleur dimanche{best ? ` (${dayLabel(best.day)})` : ""}</p>
        </div>
        <div className="rounded-3xl bg-ccr-ink p-4 text-ccr-cream">
          <p className="font-display text-3xl font-black">{current.length}</p>
          <p className="mt-1 text-xs font-semibold text-ccr-cream/60">Dimanche(s) pointé(s)</p>
        </div>
      </div>

      <Card className="mb-8">
        <h3 className="font-display text-lg font-bold">Dimanche par dimanche</h3>
        <ul className="mt-2 flex flex-wrap gap-3 text-xs text-ccr-ink/70">
          <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-ccr-blue" /> Hommes</li>
          <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-ccr-magenta" /> Femmes</li>
          <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-ccr-gold" /> Enfants</li>
          <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-ccr-sky" /> En ligne</li>
          <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-ccr-ink/30" /> Non classés</li>
        </ul>
        {current.length === 0 ? (
          <p className="mt-4 text-sm text-ccr-ink/70">Aucun dimanche pointé ce mois-ci.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {current.map((s) => (
              <li key={s.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link href={`/presences/${s.id}`} className="text-sm font-semibold first-letter:uppercase hover:text-ccr-magenta">{dayLabel(s.day)}</Link>
                  <span className="flex items-center gap-2">
                    <Delta value={s.delta} />
                    <span className="font-display text-xl font-black">{s.total}</span>
                  </span>
                </div>
                <div className="mt-1.5 flex h-3 overflow-hidden rounded-full bg-ccr-ink/5" style={{ width: `${Math.max(8, (100 * s.total) / max)}%` }}>
                  {([["MAN", "bg-ccr-blue"], ["WOMAN", "bg-ccr-magenta"], ["CHILD", "bg-ccr-gold"], ["online", "bg-ccr-sky"], ["UNKNOWN", "bg-ccr-ink/30"]] as const).map(([k, cls]) =>
                    s[k] ? <span key={k} className={cls} style={{ width: `${(100 * s[k]) / Math.max(1, s.total)}%` }} /> : null,
                  )}
                </div>
                <p className="mt-1 text-xs text-ccr-ink/70">
                  {plural(s.MAN, "homme")}, {plural(s.WOMAN, "femme")}, {plural(s.CHILD, "enfant")}
                  {s.UNKNOWN ? `, ${s.UNKNOWN} non classé${s.UNKNOWN > 1 ? "s" : ""}` : ""}, {s.online} en ligne
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mb-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-bold">Protocole : accueil et pointage</h3>
          <p className="text-xs text-ccr-ink/70">Personnes pointées grâce au QR code du badge de chacun, ce mois-ci.</p>
        </div>
        {protocole.length ? (
          <ol className="mt-4 space-y-2">
            {protocole.map((p, i) => (
              <li key={p.member.id} className="flex items-center gap-3">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black ${
                    i === 0 ? "bg-gradient-to-br from-ccr-gold-light to-ccr-orange text-ccr-ink" : i === 1 ? "bg-gradient-to-br from-ccr-sky to-ccr-blue text-white" : i === 2 ? "bg-gradient-to-br from-ccr-pink to-ccr-magenta text-white" : "bg-ccr-ink/5 text-ccr-ink/70"
                  }`}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.member.firstName} {p.member.lastName}</span>
                <span className="h-2 w-24 overflow-hidden rounded-full bg-ccr-ink/5 sm:w-40">
                  <span className="block h-full rounded-full bg-gradient-to-r from-ccr-gold-light to-ccr-orange" style={{ width: `${(100 * p.count) / protocole[0].count}%` }} />
                </span>
                <span className="w-10 text-right font-display text-lg font-black">{p.count}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 text-sm text-ccr-ink/70">Aucun pointage par badge ce mois-ci. Imprimez les badges du service d&rsquo;ordre (menu Badges) : leur verso porte le QR code de présence.</p>
        )}
      </Card>

      <Card className="mb-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-bold">Croissance sur 12 mois</h3>
          <p className="text-xs text-ccr-ink/70">Moyenne des présents par dimanche, nouveaux venus et absents relancés, mois par mois.</p>
        </div>
        {(() => {
          const top = Math.max(1, ...growth.map((g) => g.average));
          const withData = growth.filter((g) => g.sundays);
          const first = withData[0];
          const last = withData[withData.length - 1];
          const trend = first && last && first !== last && first.average ? Math.round(((last.average - first.average) / first.average) * 100) : null;
          return (
            <>
              {trend !== null ? (
                <p className={`mt-2 text-sm font-semibold ${trend >= 0 ? "text-ccr-blue" : "text-ccr-magenta"}`}>
                  {trend >= 0 ? "+" : ""}
                  {trend} % de présents en moyenne entre {monthLabel(first!.month)} et {monthLabel(last!.month)}
                </p>
              ) : null}
              <div className="mt-4 flex h-44 items-end gap-1.5 sm:gap-3" role="img" aria-label="Moyenne des présents par dimanche, sur 12 mois">
                {growth.map((g) => (
                  <Link key={g.month} href={`/presences/statistiques?mois=${g.month}`} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-[10px] font-bold text-ccr-ink/70 sm:text-xs">{g.sundays ? g.average : ""}</span>
                    <span
                      className={`w-full rounded-t-lg transition-opacity group-hover:opacity-80 ${g.month === month ? "bg-gradient-to-t from-ccr-orange to-ccr-gold-light" : g.sundays ? "bg-gradient-to-t from-ccr-blue to-ccr-sky" : "bg-ccr-ink/5"}`}
                      style={{ height: `${g.sundays ? Math.max(6, (100 * g.average) / top) : 4}%` }}
                    />
                    <span className="text-[10px] uppercase text-ccr-ink/70">
                      <span className="sm:hidden">{new Date(`${g.month}-15T12:00:00Z`).toLocaleDateString("fr-FR", { month: "narrow", timeZone: "UTC" })}</span>
                      <span className="hidden sm:inline">{new Date(`${g.month}-15T12:00:00Z`).toLocaleDateString("fr-FR", { month: "short", timeZone: "UTC" }).replace(".", "")}</span>
                    </span>
                  </Link>
                ))}
              </div>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="text-left text-xs uppercase tracking-wide text-ccr-ink/65">
                    <tr>
                      <th className="py-2 font-semibold">Mois</th>
                      <th className="py-2 text-right font-semibold">Moyenne</th>
                      <th className="py-2 text-right font-semibold">Nouveaux</th>
                      <th className="py-2 text-right font-semibold">Absents</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ccr-ink/5">
                    {[...growth].reverse().filter((g) => g.sundays || g.newcomers).map((g) => (
                      <tr key={g.month}>
                        <td className="py-2 pr-2 first-letter:uppercase">{monthLabel(g.month)}</td>
                        <td className="py-2 text-right font-semibold">{g.sundays ? g.average : "–"}</td>
                        <td className="py-2 text-right text-ccr-blue">{g.newcomers}</td>
                        <td className="py-2 text-right text-ccr-magenta">{g.absents}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          );
        })()}
      </Card>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold">Absents à relancer</h2>
            <p className="text-sm text-ccr-ink/70">
              {abs ? `Habitués (au moins 2 des 4 dimanches précédents) absents le ${dayLabel(abs.day)}.` : "Pas encore assez de dimanches pointés pour comparer."}
            </p>
          </div>
          {abs && abs.list.length && canAssign && lastId ? (
            <form action={assignAbsentRelances}>
              <input type="hidden" name="eventId" value={lastId} />
              <Button type="submit">Attribuer les relances</Button>
            </form>
          ) : null}
        </div>
        <p className="mb-3 text-xs text-ccr-ink/70">
          Chaque lundi matin, les relances sont attribuées automatiquement : chaque responsable de suivi reçoit ses absents dans « Mes tâches », les autres vont au pasteur.
        </p>
        {abs && abs.list.length ? (
          <ul className="overflow-hidden rounded-3xl border border-ccr-ink/5 bg-white">
            {abs.list.map((a, i) => (
              <li key={a.id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${i ? "border-t border-ccr-ink/5" : ""}`}>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {a.lastName ? <span className="uppercase">{a.lastName} </span> : null}
                    {a.firstName}
                  </p>
                  <p className="text-xs text-ccr-ink/70">
                    Présent(e) {a.presentOf} des 4 dimanches précédents · {a.leader ? `suivi par ${a.leader}` : "pas de responsable de suivi"}
                  </p>
                </div>
                {a.phone ? (
                  <a
                    href={waLink(a.phone, `Bonjour ${a.firstName}, tu nous as manqué dimanche au rassemblement. Tout va bien ? Nous pensons à toi. La communauté CCR Casablanca.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${WA_BUTTON}`}
                  >
                    <WhatsAppGlyph className="h-3.5 w-3.5" /> Relancer
                  </a>
                ) : (
                  <span className="text-xs text-ccr-magenta">Pas de téléphone</span>
                )}
              </li>
            ))}
          </ul>
        ) : abs ? (
          <p className="rounded-2xl border border-dashed border-ccr-ink/15 px-4 py-3 text-sm text-ccr-ink/70">Aucun habitué absent ce dimanche.</p>
        ) : null}
      </section>
    </>
  );
}
