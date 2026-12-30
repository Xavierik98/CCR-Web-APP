import { prisma, type Prisma } from "@ccr/database";

// Tâches créées par l'application au sujet d'une personne : « Nouveau à
// suivre : Awa KONE ». Elles sont envoyées à plusieurs responsables, et n'ont
// plus d'objet dès que l'un d'eux s'en est occupé.
const PERSON_TASKS = {
  suivre: ["Nouveau à suivre : ", "Prévenir "],
  confier: ["Nouveau à confier pour le suivi : "],
  integrer: ["Jeune à intégrer"],
} as const;
export type PersonTask = keyof typeof PERSON_TASKS;

const full = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim();

export const isSharedTask = (title: string) => Object.values(PERSON_TASKS).flat().some((p) => title.startsWith(p));

// Coche, chez tout le monde, les tâches automatiques devenues sans objet.
export async function closePersonTasks(person: { firstName: string; lastName: string }, kinds: PersonTask[], db: Prisma.TransactionClient = prisma) {
  const name = full(person);
  if (!name) return 0;
  const ends = [{ title: { endsWith: ` : ${name}` } }, { title: { endsWith: `, ${name}` } }];
  const { count } = await db.task.updateMany({
    where: { doneAt: null, AND: [{ OR: kinds.flatMap((k) => PERSON_TASKS[k]).map((p) => ({ title: { startsWith: p } })) }, { OR: ends }] },
    data: { doneAt: new Date() },
  });
  return count;
}

// Après une fusion : les tâches ouvertes portent le nom de la fiche gardée,
// leurs liens mènent à elle, et deux tâches devenues identiques n'en font qu'une.
export async function moveTasks(db: Prisma.TransactionClient, removed: { id: string; firstName: string; lastName: string }, kept: { id: string; firstName: string; lastName: string }) {
  const [before, after] = [full(removed), full(kept)];
  const tasks = await db.task.findMany({
    where: { doneAt: null, OR: [{ description: { contains: removed.id } }, { title: { endsWith: ` : ${before}` } }, { title: { endsWith: `, ${before}` } }] },
  });
  for (const t of tasks) {
    const title = t.title.endsWith(before) ? t.title.slice(0, -before.length) + after : t.title;
    const twin = await db.task.findFirst({ where: { NOT: { id: t.id }, assigneeId: t.assigneeId, title, doneAt: null }, select: { id: true } });
    if (twin && isSharedTask(title)) await db.task.delete({ where: { id: t.id } });
    else await db.task.update({ where: { id: t.id }, data: { title, description: t.description?.replaceAll(removed.id, kept.id) ?? null } });
  }
}
