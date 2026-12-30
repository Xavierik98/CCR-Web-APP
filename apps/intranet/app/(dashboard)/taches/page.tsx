import { prisma } from "@ccr/database";
import Link from "next/link";
import { TaskCard } from "@/components/task-card";
import { TaskNotice } from "@/components/task-notice";
import { Button, Card, Field, Input, Notice, PageHeader, Select, Textarea } from "@/components/ui";
import { ROLE_LABELS, requireAccess } from "@/lib/auth";
import { fullName } from "@/lib/labels";
import { isSharedTask } from "@/lib/task-links";
import { casablancaParts } from "@/lib/tasks";
import { createTask, deleteTask, toggleTask, updateTask } from "./actions";

// Même intitulé et même détail (le lien vers la personne) : même tâche.
const shared = (t: { id: string; title: string; description: string | null }) => (isSharedTask(t.title) ? `${t.title}|${t.description ?? ""}` : t.id);

const VUES = [
  { key: "", label: "À faire" },
  { key: "retard", label: "En retard" },
  { key: "faites", label: "Faites" },
];

// Attribution des tâches aux responsables (toute personne ayant un accès à
// l'intranet). Chacun les retrouve dans « Mes tâches » et dans son agenda.
export default async function TachesPage({
  searchParams,
}: {
  searchParams: Promise<{ cree?: string; supprime?: string; modifie?: string; erreur?: string; vue?: string; personne?: string; faite?: string; rouverte?: string }>;
}) {
  await requireAccess("taches", "edit");
  const { cree, supprime, modifie, erreur, vue = "", personne = "", faite, rouverte } = await searchParams;
  const now = new Date();
  const who = personne ? { assigneeId: personne } : {};
  const views = { "": { doneAt: null }, retard: { doneAt: null, dueAt: { lt: now } }, faites: { NOT: { doneAt: null } } };
  const view = Object.hasOwn(views, vue) ? (vue as keyof typeof views) : "";
  const done = view === "faites";

  const [users, rows, ...counts] = await Promise.all([
    prisma.user.findMany({ include: { member: { select: { firstName: true, lastName: true } } }, orderBy: { email: "asc" } }),
    prisma.task.findMany({
      where: { ...views[view], ...who },
      orderBy: done ? { doneAt: "desc" } : { dueAt: "asc" },
      take: done ? 100 : 300,
    }),
    ...VUES.map((v) => prisma.task.findMany({ where: { ...views[v.key as keyof typeof views], ...who }, select: { id: true, title: true, description: true } }).then((l) => new Set(l.map(shared)).size)),
  ]);
  // Une tâche automatique envoyée à plusieurs responsables n'apparaît qu'une
  // fois, avec leurs noms : la terminer la termine pour tous.
  const groups = new Map<string, typeof rows>();
  for (const t of rows) groups.set(shared(t), [...(groups.get(shared(t)) ?? []), t]);
  const tasks = [...groups.values()].map((g) => ({ ...g[0], assignees: g.map((t) => t.assigneeId) }));
  const names = new Map(users.map((u) => [u.id, u.member ? fullName(u.member) : u.email]));
  const people = users.map((u) => [u.id, `${names.get(u.id)} (${ROLE_LABELS[u.role]})`] as [string, string]).sort((a, b) => a[1].localeCompare(b[1], "fr"));
  const link = (v: string) => {
    const q = new URLSearchParams({ ...(v ? { vue: v } : {}), ...(personne ? { personne } : {}) }).toString();
    return q ? `/taches?${q}` : "/taches";
  };

  return (
    <>
      <PageHeader
        title="Tâches des responsables"
        subtitle="Chaque tâche apparaît dans « Mes tâches » de la personne et dans son agenda. Vous êtes prévenu quand elle est faite."
      />
      {cree ? <Notice>Tâche assignée.</Notice> : null}
      {modifie ? <Notice>Tâche modifiée.</Notice> : null}
      {supprime ? <Notice>Tâche supprimée.</Notice> : null}
      <TaskNotice done={faite} reopened={rouverte} back={link(view)} />
      {erreur ? <Notice tone="magenta">Indiquez la personne, l&rsquo;intitulé, la date et l&rsquo;heure.</Notice> : null}

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {VUES.map((v, i) => (
              <Link
                key={v.key}
                href={link(v.key)}
                aria-current={v.key === view ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${v.key === view ? "bg-ccr-ink text-ccr-cream" : "bg-white text-ccr-ink/70 ring-1 ring-ccr-ink/10 hover:text-ccr-ink"}`}
              >
                {v.label} {counts[i]}
              </Link>
            ))}
            <form className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
              {view ? <input type="hidden" name="vue" value={view} /> : null}
              <Select aria-label="Filtrer par personne" name="personne" defaultValue={personne} empty="Tout le monde" options={people} className="mt-0 sm:max-w-[220px]" />
              <button type="submit" className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-semibold ring-1 ring-ccr-ink/15 hover:ring-ccr-ink/40">Filtrer</button>
            </form>
          </div>
          {tasks.length === 0 ? (
            <Card>
              <p className="text-sm text-ccr-ink/70">{done ? "Aucune tâche terminée." : view === "retard" ? "Aucune tâche en retard." : "Aucune tâche en cours."}</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {tasks.map((t) => {
                const at = casablancaParts(t.dueAt);
                return (
                  <TaskCard
                    key={t.id}
                    task={t}
                    who={[...new Set(t.assignees.map((a) => names.get(a)))].join(", ")}
                    actions={
                      <form action={toggleTask}>
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="etat" value={t.doneAt ? "ouvrir" : "faite"} />
                        <input type="hidden" name="retour" value={link(view)} />
                        <Button type="submit" variant={t.doneAt ? "secondary" : "primary"}>{t.doneAt ? "Rouvrir" : "Marquer faite"}</Button>
                      </form>
                    }
                  >
                    <details className="mt-3">
                      <summary className="cursor-pointer text-xs font-semibold text-ccr-blue">Modifier ou supprimer</summary>
                      <form action={updateTask} className="mt-3 grid gap-3 rounded-2xl bg-ccr-cream p-4">
                        <input type="hidden" name="id" value={t.id} />
                        <Field label="Responsable"><Select name="assigneeId" required defaultValue={t.assigneeId} options={people} /></Field>
                        <Field label="Tâche"><Input name="title" required maxLength={160} defaultValue={t.title} /></Field>
                        <Field label="Détails"><Textarea name="description" rows={3} defaultValue={t.description ?? ""} /></Field>
                        <div className="grid grid-cols-2 gap-3">
                          <Field label="Date"><Input name="date" type="date" required defaultValue={at.day} /></Field>
                          <Field label="Heure"><Input name="time" type="time" required defaultValue={at.time} /></Field>
                        </div>
                        <Button type="submit">Enregistrer</Button>
                      </form>
                      <form action={deleteTask} className="mt-3 flex flex-wrap items-center gap-3">
                        <input type="hidden" name="id" value={t.id} />
                        <label className="flex items-center gap-2 text-xs text-ccr-ink/70">
                          <input type="checkbox" required className="h-4 w-4 accent-ccr-magenta" /> Je confirme la suppression
                        </label>
                        <button type="submit" className="text-xs font-semibold text-ccr-magenta hover:underline">Supprimer la tâche</button>
                      </form>
                    </details>
                  </TaskCard>
                );
              })}
            </div>
          )}
        </div>

        <Card className="self-start">
          <h2 className="font-display text-lg font-bold">Assigner une tâche</h2>
          {users.length === 0 ? (
            <p className="mt-2 text-sm text-ccr-ink/70">Donnez d&rsquo;abord un accès à l&rsquo;intranet au responsable (rubrique Accès et rôles).</p>
          ) : (
            <form action={createTask} className="mt-4 space-y-4">
              <Field label="Responsable">
                <Select name="assigneeId" required empty="Choisir…" options={people} />
              </Field>
              <Field label="Tâche">
                <Input name="title" required maxLength={160} placeholder="Ex. Préparer la louange de dimanche" />
              </Field>
              <Field label="Détails (facultatif)">
                <Textarea name="description" rows={3} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Date">
                  <Input name="date" type="date" required />
                </Field>
                <Field label="Heure">
                  <Input name="time" type="time" defaultValue="09:00" required />
                </Field>
              </div>
              <Button type="submit">Assigner</Button>
            </form>
          )}
          <p className="mt-4 text-xs text-ccr-ink/70">
            Seules les personnes ayant un accès à l&rsquo;intranet apparaissent dans la liste.
          </p>
        </Card>
      </div>
    </>
  );
}
