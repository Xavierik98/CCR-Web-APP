import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "./ui";
import { formatDue } from "@/lib/tasks";

type TaskLike = { title: string; description: string | null; dueAt: Date; doneAt: Date | null };

// Détails d'une tâche : le lien « Détail : /… » écrit par l'application
// devient un vrai lien.
export function TaskDescription({ text }: { text: string }) {
  return (
    <div className="mt-2 text-sm text-ccr-ink/80">
      {text.split("\n").map((line, i) => {
        const link = line.match(/^Détail : (\/\S+)$/);
        const phone = line.match(/^Téléphone : (\+?[\d\s.-]{8,})$/);
        return link ? (
          <Link key={i} href={link[1]} className="mt-1 inline-block font-semibold text-ccr-magenta hover:underline">
            Voir le détail
          </Link>
        ) : phone ? (
          <a key={i} href={`tel:${phone[1].replace(/[^\d+]/g, "")}`} className="block font-semibold text-ccr-blue hover:underline">
            {phone[1]}
          </a>
        ) : (
          <span key={i} className="block">{line}</span>
        );
      })}
    </div>
  );
}

// Une tâche, partout la même : intitulé, personne, échéance, puis boutons.
export function TaskCard({ task, who, children, actions }: { task: TaskLike; who?: string; children?: ReactNode; actions: ReactNode }) {
  const late = !task.doneAt && task.dueAt < new Date();
  return (
    <article className={`rounded-3xl border bg-white p-4 shadow-sm md:p-5 ${late ? "border-ccr-magenta/40" : "border-ccr-ink/10"}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h3 className={`font-display text-base font-bold md:text-lg ${task.doneAt ? "text-ccr-ink/70" : ""}`}>{task.title}</h3>
          {who ? <p className="text-sm font-semibold text-ccr-ink/80">{who}</p> : null}
          <p className={`mt-0.5 flex flex-wrap items-center gap-2 text-sm ${late ? "font-semibold text-ccr-magenta" : "text-ccr-ink/70"}`}>
            {task.doneAt ? `Terminée ${formatDue(task.doneAt)}` : formatDue(task.dueAt)}
            {task.doneAt ? <Badge tone="blue">Faite</Badge> : late ? <Badge tone="magenta">En retard</Badge> : null}
          </p>
          {task.description ? <TaskDescription text={task.description} /> : null}
          {children}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      </div>
    </article>
  );
}
