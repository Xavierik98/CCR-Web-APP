import { prisma } from "@ccr/database";
import Link from "next/link";
import { Button, ButtonLink, Card, Field, Input, Notice, PageHeader, Select, Table } from "@/components/ui";
import { Icon } from "@/components/icons";
import { isPastDay } from "@/lib/attendance-lock";
import { requireUser } from "@/lib/auth";
import { attendanceScope } from "@/lib/children";
import { redirect } from "next/navigation";
import { formatDate } from "@/lib/labels";
import { casablancaToday, formatDay, recentSundays } from "@/lib/programme";
import { createEvent, openSunday } from "./actions";
import QRCode from "qrcode";
import { siteOrigin } from "@/lib/tasks";

const dayOf = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" });

// Module Présences. Les rassemblements ont lieu le dimanche : les dates sont proposées
// automatiquement. Le nombre de présents n'est jamais stocké, il est recompté
// à chaque affichage depuis les pointages réels.
export default async function PresencesPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const user = await requireUser();
  const scope = await attendanceScope(user);
  if (!scope.view) redirect("/tableau-de-bord?erreur=role");
  const editable = scope.edit;
  const { erreur } = await searchParams;

  const checkinUrl = `${await siteOrigin()}/pointage`;
  const qrOpts = { margin: 1, color: { dark: "#201C16", light: "#FFFFFF" } };
  const [qrSvg, qrPng] = await Promise.all([
    QRCode.toString(checkinUrl, { ...qrOpts, type: "svg" }),
    QRCode.toDataURL(checkinUrl, { ...qrOpts, width: 1024 }),
  ]);
  const [events, rows] = await Promise.all([
    prisma.serviceEvent.findMany({ orderBy: { startAt: "desc" } }),
    prisma.attendance.findMany({
      where: { present: true },
      select: { eventId: true, member: { select: { category: true } } },
    }),
  ]);
  const counts = new Map<string, { total: number; MAN: number; WOMAN: number; CHILD: number }>();
  for (const r of rows) {
    const c = counts.get(r.eventId) ?? { total: 0, MAN: 0, WOMAN: 0, CHILD: 0 };
    c.total += 1;
    if (r.member.category) c[r.member.category] += 1;
    counts.set(r.eventId, c);
  }

  // Dimanche du jour (ou prochain) et les quatre précédents, avec leur rassemblement
  // s'il a déjà été ouvert.
  const today = casablancaToday();
  const byDay = new Map(events.filter((e) => e.type === "SERVICE").map((e) => [dayOf(e.startAt), e]));
  const sundays = recentSundays(4).map((day) => ({ day, event: byDay.get(day) ?? null }));

  return (
    <>

      <PageHeader
        title="Présences"
        subtitle={scope.childrenOnly ? "Présences des enfants de l'Écodim : ouvrez le dimanche, puis cochez les enfants présents." : "Les rassemblements ont lieu le dimanche : les dates sont proposées automatiquement."}
        action={!scope.reports ? undefined : <ButtonLink href="/presences/statistiques">Statistiques et absents</ButtonLink>}
      />

      <Card className="mb-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div
            className="w-36 shrink-0 self-center rounded-xl border border-ccr-ink/10 bg-white p-2 sm:self-auto"
            // SVG généré côté serveur par la bibliothèque qrcode (aucun contenu saisi par un tiers).
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold">QR code de présence (accueil, protocole)</h2>
            <p className="mt-1 text-sm text-ccr-ink/70">
              Le protocole le présente à l&rsquo;entrée : chaque membre le scanne, retrouve son nom et valide sa présence, sans compte ni mot de passe. Ouvert le dimanche de 8h30 à 14h30 (et pendant les rassemblements enregistrés ici). Les présences s&rsquo;ajoutent au pointage du jour.
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-sm font-semibold">
              <a href="/ecran-presence" className="rounded-full bg-gradient-to-r from-ccr-gold-light to-ccr-orange px-4 py-2 text-ccr-ink shadow">Afficher en grand (tablette)</a>
              <a href={qrPng} download="qr-presence-ccr.png" className="rounded-full bg-ccr-ink px-4 py-2 text-ccr-cream hover:bg-ccr-ink/85">Télécharger le QR code (affiche)</a>
              <a href={checkinUrl} target="_blank" rel="noreferrer" className="rounded-full border border-ccr-ink/15 bg-white px-4 py-2 hover:border-ccr-ink">Ouvrir la page</a>
            </div>
          </div>
        </div>
      </Card>
      {erreur === "cloture" ? (
        <Notice tone="magenta">Cette date est passée : le pointage est clôturé. Seul le super administrateur peut le modifier.</Notice>
      ) : erreur ? (
        <Notice tone="magenta">Cette date n&rsquo;est pas valide.</Notice>
      ) : null}

      <div className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {sundays.map(({ day, event }, i) => {
          const c = event ? counts.get(event.id) : undefined;
          const upcoming = day > today;
          const label = i === 0 ? (upcoming ? "Prochain dimanche" : "Aujourd'hui") : i === 1 ? "Dimanche dernier" : null;
          return (
            <div
              key={day}
              className={`flex flex-col rounded-2xl border p-4 ${i === 0 ? "border-ccr-ink bg-ccr-ink text-ccr-cream" : "border-ccr-ink/[0.06] bg-white"}`}
            >
              <p className={`text-[11px] font-semibold uppercase tracking-wide ${i === 0 ? "text-ccr-gold-light" : "text-ccr-ink/70"}`}>
                {label ?? "Dimanche"}
              </p>
              <p className="mt-1 font-semibold first-letter:uppercase">{formatDay(day).replace(/ \d{4}$/, "")}</p>
              <p className={`mt-2 font-display text-3xl font-black [font-variant-numeric:lining-nums] ${c ? "" : "opacity-40"}`}>
                {c?.total ?? 0}
              </p>
              <p className={`text-xs ${i === 0 ? "text-ccr-cream/60" : "text-ccr-ink/70"}`}>
                {c ? `${c.MAN} H, ${c.WOMAN} F, ${c.CHILD} E` : event ? "aucun présent coché" : "pas encore pointé"}
              </p>
              <div className="mt-auto pt-3">
                {event ? (
                  <Link
                    href={`/presences/${event.id}`}
                    className={`inline-flex items-center gap-1 text-sm font-semibold ${i === 0 ? "text-ccr-gold-light" : "text-ccr-magenta"} hover:underline`}
                  >
                    {editable && !isPastDay(day, user.role) ? "Pointer" : "Voir"} <Icon name="arrow" className="h-4 w-4" />
                  </Link>
                ) : editable && !isPastDay(day, user.role) ? (
                  <form action={openSunday}>
                    <input type="hidden" name="day" value={day} />
                    <button
                      type="submit"
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold ${
                        i === 0 ? "bg-ccr-gold text-ccr-ink hover:bg-ccr-gold-light" : "border border-ccr-ink/20 hover:border-ccr-ink"
                      }`}
                    >
                      Ouvrir le pointage
                    </button>
                  </form>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className={`grid gap-6 ${scope.manage ? "lg:grid-cols-[2fr_1fr]" : ""}`}>
        <Table head={["Rassemblement", "Date", "Présents", "Hommes", "Femmes", "Enfants"]}>
          {events.map((e) => {
            const c = counts.get(e.id) ?? { total: 0, MAN: 0, WOMAN: 0, CHILD: 0 };
            return (
              <tr key={e.id} className="hover:bg-ccr-gold/5">
                <td className="px-4 py-3">
                  <Link href={`/presences/${e.id}`} className="font-semibold hover:text-ccr-magenta">
                    {e.title}
                  </Link>
                </td>
                <td className="px-4 py-3 text-ccr-ink/70">{formatDate(e.startAt)}</td>
                <td className="px-4 py-3 font-semibold">{c.total}</td>
                <td className="px-4 py-3 text-ccr-ink/70">{c.MAN}</td>
                <td className="px-4 py-3 text-ccr-ink/70">{c.WOMAN}</td>
                <td className="px-4 py-3 text-ccr-ink/70">{c.CHILD}</td>
              </tr>
            );
          })}
        </Table>

        {scope.manage ? (
          <Card className="self-start">
            <details>
              <summary className="cursor-pointer font-display text-lg font-bold">Rassemblement exceptionnel</summary>
              <p className="mt-2 text-sm text-ccr-ink/70">Seulement pour un événement en dehors du dimanche.</p>
              <form action={createEvent} className="mt-4 space-y-4">
                <Field label="Intitulé">
                  <Input name="title" placeholder="Ex. Nuit de prière" required />
                </Field>
                <Field label="Date">
                  <Input name="date" type="date" required />
                </Field>
                <Field label="Heure">
                  <Input name="time" type="time" defaultValue="19:30" />
                </Field>
                <Field label="Type">
                  <Select
                    name="type"
                    defaultValue="OTHER"
                    options={{ SERVICE: "Rassemblement", MEETING: "Réunion", CONFERENCE: "Conférence", OTHER: "Autre" }}
                  />
                </Field>
                <Button type="submit">Créer et pointer</Button>
              </form>
            </details>
          </Card>
        ) : null}
      </div>
    </>
  );
}
