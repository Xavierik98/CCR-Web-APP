import Link from "next/link";
import { prisma } from "@ccr/database";
import { Card, Notice, PageHeader } from "@/components/ui";
import { ShareText } from "@/components/share-text";
import { WA_BUTTON, WhatsAppGlyph } from "@/components/whatsapp-glyph";
import { WhatsAppPreview } from "@/components/whatsapp-preview";
import { canEdit, canView, requireUser } from "@/lib/auth";
import { birthdayLabel, groupMessage, upcomingBirthdays, wishMessage, type Birthday } from "@/lib/birthdays";
import { waLink } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

const MONTHS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

const ABR = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

const when = (d: number) => (d === 0 ? "Aujourd'hui" : d === 1 ? "Demain" : `Dans ${d} jours`);

function Wish({ b, dark = false }: { b: Birthday; dark?: boolean }) {
  const phone = b.phone ?? (b.isChild ? b.guardianPhone : null);
  if (!phone) return <span className={`text-xs ${dark ? "text-ccr-cream/50" : "text-ccr-ink/40"}`}>{b.isChild ? "Numéro du parent inconnu" : "Pas de numéro"}</span>;
  return (
    <a
      href={waLink(phone, wishMessage(b))}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${WA_BUTTON}`}
    >
      <WhatsAppGlyph className="h-3.5 w-3.5" />
      {b.isChild && !b.phone ? "Souhaiter (parent)" : "Souhaiter"}
    </a>
  );
}

function Row({ b, showAge }: { b: Birthday; showAge: boolean }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-2xl bg-ccr-cream text-ccr-ink">
        <span className="font-display text-base font-black leading-none">{b.day}</span>
        <span className="text-[9px] font-semibold uppercase tracking-wide text-ccr-ink/50">{ABR[b.month - 1]}</span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">
          {b.firstName} {b.lastName}
          {b.isChild ? <span className="ml-2 rounded-full bg-ccr-sky/15 px-2 py-0.5 text-[10px] font-semibold text-ccr-blue">Enfant</span> : null}
        </p>
        <p className="truncate text-xs text-ccr-ink/55">
          {when(b.inDays)}
          {showAge ? ` · ${b.age} ans` : ""}
          {b.departments.length ? ` · ${b.departments.join(", ")}` : ""}
        </p>
      </div>
      {/* Numéros visibles seulement pour qui a accès aux fiches membres. */}
      {showAge ? <Wish b={b} /> : null}
    </li>
  );
}

// Anniversaires de la famille CCR : ceux du jour à fêter tout de suite, puis
// la semaine et le reste de l'année. Le matin même, tout l'intranet reçoit
// une notification.
export default async function AnniversairesPage() {
  const user = await requireUser();
  const showAge = canView(user.role, "membres");
  const [list, total, sans] = await Promise.all([
    upcomingBirthdays(365),
    prisma.member.count({ where: { membershipStatus: "ACTIVE" } }),
    prisma.member.count({ where: { membershipStatus: "ACTIVE", birthDate: null } }),
  ]);
  const today = list.filter((b) => b.inDays === 0);
  const week = list.filter((b) => b.inDays >= 1 && b.inDays <= 7);
  const later = list.filter((b) => b.inDays > 7);
  const byMonth = new Map<string, Birthday[]>();
  for (const b of later) {
    const key = MONTHS[b.month - 1];
    byMonth.set(key, [...(byMonth.get(key) ?? []), b]);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Anniversaires" subtitle="Chaque matin, l'intranet prévient tout le monde des anniversaires du jour pour fêter la personne." />

      {today.length ? (
        <section className="relative overflow-hidden rounded-3xl bg-ccr-ink p-6 text-ccr-cream shadow-xl md:p-8">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-ccr-spectrum" />
          <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-ccr-magenta/30 blur-3xl" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-20 left-10 h-56 w-56 rounded-full bg-ccr-gold/25 blur-3xl" />
          <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-ccr-gold-light">Aujourd&apos;hui, on fête</p>
              <ul className="mt-4 space-y-3">
                {today.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/10 p-4 backdrop-blur">
                    <div className="min-w-0">
                      <p className="font-display text-2xl font-black leading-tight">
                        {b.firstName} {b.lastName}
                      </p>
                      <p className="text-sm text-ccr-cream/70">
                        {showAge || b.isChild ? `${b.age} ans` : birthdayLabel(b)}
                        {b.departments.length ? ` · ${b.departments.join(", ")}` : ""}
                      </p>
                    </div>
                    {showAge ? <Wish b={b} dark /> : null}
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-3">
              <p className="text-sm font-semibold text-ccr-cream/80">Message pour le groupe de la communauté</p>
              <WhatsAppPreview text={groupMessage(today)} />
              <ShareText text={groupMessage(today)} label="Publier sur WhatsApp" />
            </div>
          </div>
        </section>
      ) : (
        <Card>
          <p className="font-display text-lg font-bold">Pas d&apos;anniversaire aujourd&apos;hui</p>
          <p className="mt-1 text-sm text-ccr-ink/60">
            {list[0] ? `Le prochain : ${list[0].firstName} ${list[0].lastName}, le ${birthdayLabel(list[0])} (${when(list[0].inDays).toLowerCase()}).` : "Aucune date de naissance n'est encore connue."}
          </p>
        </Card>
      )}

      {sans > 0 ? (
        <Notice>
          {total - sans} membre{total - sans > 1 ? "s" : ""} sur {total} {total - sans > 1 ? "ont" : "a"} une date de naissance dans sa fiche. La campagne de mise à jour des fiches complète les autres.
          {canEdit(user.role, "membres") ? (
            <>
              {" "}
              <Link href="/membres/mise-a-jour" className="font-semibold underline">
                Voir la campagne
              </Link>
            </>
          ) : null}
        </Notice>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl font-bold">Cette semaine</h2>
          {week.length ? (
            <ul className="mt-2 divide-y divide-ccr-ink/5">
              {week.map((b) => (
                <Row key={b.id} b={b} showAge={showAge} />
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ccr-ink/55">Aucun anniversaire dans les 7 prochains jours.</p>
          )}
        </Card>

        <Card>
          <h2 className="font-display text-xl font-bold">Dans l&apos;année</h2>
          {byMonth.size ? (
            <div className="mt-2 space-y-4">
              {[...byMonth].map(([month, rows]) => (
                <div key={month}>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ccr-ink/45">{month}</p>
                  <ul className="divide-y divide-ccr-ink/5">
                    {rows.map((b) => (
                      <Row key={b.id} b={b} showAge={showAge} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-ccr-ink/55">Rien d&apos;autre pour le moment.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
