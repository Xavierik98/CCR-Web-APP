import { prisma } from "@ccr/database";
import { notFound, redirect } from "next/navigation";
import { Button, Card, Field, Input, Notice, PageHeader, Select, Textarea } from "@/components/ui";
import { requireAccess } from "@/lib/auth";
import { canManageDepartment, visibleDepartmentIds } from "@/lib/department-programme";
import { fullName } from "@/lib/labels";
import { addLesson, deleteLesson, moveLesson, toggleLesson } from "./actions";
import { ProgressCell } from "./progress-cell";

export const dynamic = "force-dynamic";

const fmt = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });

// Écodim : les leçons apprises et à venir sur une ligne du temps, et le niveau
// de chaque enfant aux activités d'évaluation.
export default async function EcodimPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ enregistre?: string; erreur?: string }> }) {
  const user = await requireAccess("departements");
  const { id } = await params;
  const { enregistre, erreur } = await searchParams;
  const visible = await visibleDepartmentIds(user);
  if (visible !== "all" && !visible.includes(id)) redirect("/departements");
  const dept = await prisma.department.findUnique({
    where: { id },
    include: {
      lessons: { orderBy: { position: "asc" }, include: { progress: true } },
      memberships: { include: { member: { select: { id: true, firstName: true, lastName: true, category: true } } }, orderBy: { member: { firstName: "asc" } } },
    },
  });
  if (!dept) notFound();
  const manage = await canManageDepartment(user, dept.id);
  const enfants = dept.memberships.filter((m) => m.member.category === "CHILD" || m.role === "Enfant").map((m) => m.member);
  const lessons = dept.lessons;
  const activites = lessons.filter((l) => l.kind === "ACTIVITE");
  const faites = lessons.filter((l) => l.done).length;
  const pct = lessons.length ? Math.round((100 * faites) / lessons.length) : 0;
  const nextIndex = lessons.findIndex((l) => !l.done);

  return (
    <>
      <PageHeader title="Écodim : leçons et progression" subtitle="Le programme de l'école du dimanche, de la première leçon à la dernière, et le niveau de chaque enfant." back={{ href: `/departements/${dept.id}`, label: dept.name }} />
      {enregistre ? <Notice>Enregistré.</Notice> : null}
      {erreur === "titre" ? <Notice tone="magenta">Indiquez le titre de la leçon ou de l&rsquo;activité.</Notice> : null}

      <Card className="mb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">Ligne du temps</h2>
            <p className="text-sm text-ccr-ink/60">{faites} sur {lessons.length} faite(s) · {lessons.length - faites} à venir</p>
          </div>
          <div className="w-full max-w-xs">
            <div className="h-2.5 overflow-hidden rounded-full bg-ccr-ink/5">
              <div className="h-full rounded-full bg-ccr-spectrum" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1 text-right text-xs font-semibold text-ccr-ink/60">{pct} % du programme</p>
          </div>
        </div>
        {lessons.length ? (
          <ol className="relative mt-6 space-y-0 border-l-2 border-ccr-ink/10 pl-6 md:flex md:gap-4 md:overflow-x-auto md:border-l-0 md:border-t-2 md:pl-0 md:pt-6">
            {lessons.map((l, i) => (
              <li key={l.id} className="relative pb-6 md:w-56 md:shrink-0 md:pb-2">
                <span
                  className={`absolute -left-[33px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 md:-top-[33px] md:left-0 ${
                    l.done ? "border-ccr-gold bg-ccr-gold" : i === nextIndex ? "border-ccr-magenta bg-white ring-4 ring-ccr-magenta/20" : "border-ccr-ink/25 bg-white"
                  }`}
                />
                {i === nextIndex ? <span className="mb-1 inline-block rounded-full bg-ccr-magenta px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Prochaine</span> : null}
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ccr-ink/45">
                  {l.kind === "ACTIVITE" ? "Activité d'évaluation" : `Leçon ${lessons.slice(0, i + 1).filter((x) => x.kind === "LECON").length}`}
                  {l.plannedFor ? ` · ${fmt(l.plannedFor)}` : ""}
                </p>
                <p className={`font-semibold leading-snug ${l.done ? "text-ccr-ink" : "text-ccr-ink/80"}`}>{l.title}</p>
                {l.summary ? <p className="mt-0.5 text-xs text-ccr-ink/55">{l.summary}</p> : null}
                {manage ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <form action={toggleLesson}>
                      <input type="hidden" name="id" value={l.id} />
                      <button type="submit" className={`rounded-full px-2.5 py-1 font-semibold ${l.done ? "bg-ccr-gold/20 text-ccr-gold-deep" : "border border-ccr-ink/15 text-ccr-ink/70 hover:border-ccr-ink"}`}>
                        {l.done ? "Faite ✓" : "Marquer faite"}
                      </button>
                    </form>
                    <form action={moveLesson}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="dir" value="up" /><button type="submit" title="Avancer" className="text-ccr-ink/50 hover:text-ccr-ink">←</button></form>
                    <form action={moveLesson}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="dir" value="down" /><button type="submit" title="Reculer" className="text-ccr-ink/50 hover:text-ccr-ink">→</button></form>
                    <form action={deleteLesson}><input type="hidden" name="id" value={l.id} /><button type="submit" className="text-ccr-magenta hover:underline">Retirer</button></form>
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-sm text-ccr-ink/55">Aucune leçon pour l&rsquo;instant : ajoutez la première ci-dessous.</p>
        )}
        {manage ? (
          <details className="mt-4 border-t border-ccr-ink/10 pt-3" open={!lessons.length}>
            <summary className="cursor-pointer text-sm font-semibold text-ccr-magenta">+ Ajouter une leçon ou une activité</summary>
            <form action={addLesson} className="mt-3 grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="departmentId" value={dept.id} />
              <Field label="Titre"><Input name="title" required placeholder="Ex. La création, Noé et l'arche, Quiz des paraboles" /></Field>
              <Field label="Type"><Select name="kind" defaultValue="LECON" options={[["LECON", "Leçon"], ["ACTIVITE", "Activité d'évaluation (niveau des enfants)"]]} /></Field>
              <Field label="Date prévue (facultatif)"><Input name="plannedFor" type="date" /></Field>
              <Field label="Résumé (facultatif)"><Textarea name="summary" rows={2} placeholder="Verset clé, objectif, matériel…" /></Field>
              <div className="sm:col-span-2"><Button type="submit">Ajouter</Button></div>
            </form>
          </details>
        ) : null}
      </Card>

      <Card>
        <h2 className="font-display text-lg font-bold">Niveau des enfants</h2>
        <p className="text-sm text-ccr-ink/60">Pour chaque activité d&rsquo;évaluation : acquis, en cours ou à revoir. Enregistré dès le choix.</p>
        {!enfants.length ? (
          <p className="mt-3 text-sm text-ccr-ink/55">Aucun enfant rattaché à l&rsquo;Écodim.</p>
        ) : !activites.length ? (
          <p className="mt-3 text-sm text-ccr-ink/55">Ajoutez une « Activité d&rsquo;évaluation » à la ligne du temps pour noter le niveau des {enfants.length} enfants.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-ccr-ink/45">
                  <th className="sticky left-0 bg-white/90 py-2 pr-3 font-semibold">Enfant</th>
                  {activites.map((a) => (
                    <th key={a.id} className="px-1 py-2 font-semibold normal-case tracking-normal">{a.title}</th>
                  ))}
                  <th className="px-2 py-2 text-right font-semibold">Acquis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ccr-ink/5">
                {enfants.map((e) => {
                  const acquis = activites.filter((a) => a.progress.find((p) => p.memberId === e.id)?.level === "ACQUIS").length;
                  return (
                    <tr key={e.id}>
                      <td className="sticky left-0 bg-white/90 py-2 pr-3 font-semibold">{fullName(e)}</td>
                      {activites.map((a) => (
                        <td key={a.id} className="px-1 py-1.5">
                          <ProgressCell lessonId={a.id} memberId={e.id} level={a.progress.find((p) => p.memberId === e.id)?.level ?? ""} editable={manage} />
                        </td>
                      ))}
                      <td className="px-2 py-2 text-right font-display font-black">{Math.round((100 * acquis) / activites.length)} %</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
