import { prisma } from "@ccr/database";
import { casablancaNow } from "./programme";

// Sonnerie qui s'habitue à chaque personne. On retient seulement deux choses :
// à quelles heures elle utilise l'intranet, et quelles sortes d'alertes elle
// ouvre. Une alerte arrive toujours ; elle est seulement discrète (sans son)
// hors de ses heures ou quand elle n'ouvre jamais ce genre d'alerte.
// L'important sonne quoi qu'il arrive.

export const KINDS = {
  tache: { label: "Tâches qui vous sont confiées", important: true },
  demande: { label: "Demandes pour rejoindre votre équipe", important: true },
  annonce: { label: "Annonces à publier", important: true },
  securite: { label: "Alertes de sécurité", important: true },
  test: { label: "Essai", important: true },
  message: { label: "Messages du site", important: false },
  fiche: { label: "Fiches à valider", important: false },
  soutien: { label: "Demandes de soutien", important: false },
  besoin: { label: "États de besoin", important: false },
  decision: { label: "Réponses aux états de besoin", important: false },
  terminee: { label: "Tâches terminées", important: false },
  anniversaires: { label: "Anniversaires", important: false },
} as const;
export type Kind = keyof typeof KINDS;
export const isKind = (v: unknown): v is Kind => typeof v === "string" && Object.hasOwn(KINDS, v);

export type Habits = {
  adapt: boolean;
  // Heures d'utilisation (0 à 23, heure de Casablanca) et jours observés.
  hours: number[];
  days: number;
  lastDay: string;
  // Par sorte d'alerte : reçues, ouvertes.
  kinds: Partial<Record<Kind, [number, number]>>;
};

export const emptyHabits = (): Habits => ({ adapt: true, hours: Array(24).fill(0), days: 0, lastDay: "", kinds: {} });

const DAYS_TO_LEARN = 5;
const RECEIVED_TO_LEARN = 8;

export function parseHabits(raw: string | undefined | null): Habits {
  const h = emptyHabits();
  try {
    const v = JSON.parse(raw ?? "") as Partial<Habits>;
    h.adapt = v.adapt !== false;
    if (Array.isArray(v.hours) && v.hours.length === 24) h.hours = v.hours.map((n) => (Number.isFinite(n) && n > 0 ? n : 0));
    h.days = Number(v.days) || 0;
    h.lastDay = String(v.lastDay ?? "");
    for (const [k, c] of Object.entries(v.kinds ?? {})) if (isKind(k) && Array.isArray(c)) h.kinds[k] = [Number(c[0]) || 0, Number(c[1]) || 0];
  } catch {}
  return h;
}

export const learnedHours = (h: Habits) => h.days >= DAYS_TO_LEARN;

// Heure habituelle : elle, ou l'heure voisine, compte pour une vraie part de
// l'utilisation (un passage isolé à 3 h du matin n'en fait pas une habitude).
export function usualHour(h: Habits, hour: number) {
  const total = h.hours.reduce((a, b) => a + b, 0);
  const near = h.hours[(hour + 23) % 24] / 2 + h.hours[hour] + h.hours[(hour + 1) % 24] / 2;
  return total > 0 && near / total >= 0.05;
}

export function ignored(h: Habits, kind: Kind) {
  const [received, opened] = h.kinds[kind] ?? [0, 0];
  return !KINDS[kind].important && received >= RECEIVED_TO_LEARN && opened / received < 0.1;
}

// Faut-il sonner ? Tant que la personne n'est pas connue, oui.
export function shouldRing(h: Habits, kind: Kind, hour: number) {
  if (!h.adapt || KINDS[kind].important) return true;
  if (ignored(h, kind)) return false;
  return !learnedHours(h) || usualHour(h, hour);
}

export function noteActive(h: Habits, now: Date) {
  const day = now.toISOString().slice(0, 10);
  if (day !== h.lastDay) {
    h.lastDay = day;
    h.days += 1;
    // Les habitudes changent : l'ancien s'efface peu à peu.
    h.hours = h.hours.map((n) => Math.round(n * 0.97 * 1000) / 1000);
  }
  h.hours[now.getUTCHours()] += 1;
}

export function noteKind(h: Habits, kind: Kind, what: "received" | "opened") {
  const c = h.kinds[kind] ?? [0, 0];
  if (what === "received") c[0] += 1;
  else c[1] = Math.min(c[1] + 1, Math.max(c[0], 1));
  // Au-delà de 40, on divise par deux : une nouvelle habitude se voit vite.
  h.kinds[kind] = c[0] > 40 ? [c[0] / 2, c[1] / 2] : c;
}

// « de 8 h à 13 h et de 18 h à 22 h »
export function hoursText(h: Habits) {
  const on = Array.from({ length: 24 }, (_, i) => usualHour(h, i));
  if (on.every(Boolean)) return "à toute heure";
  const start = on.findIndex((v, i) => v && !on[(i + 23) % 24]);
  if (start < 0) return "";
  const out: string[] = [];
  for (let k = 0, from = -1; k <= 24; k++) {
    const i = (start + k) % 24;
    if (k < 24 && on[i]) from = from < 0 ? i : from;
    else if (from >= 0) {
      out.push(`de ${from} h à ${i} h`);
      from = -1;
    }
  }
  return out.join(", ").replace(/, ([^,]*)$/, " et $1");
}

// --- Enregistrement : une ligne de réglage par compte, sans autre donnée.
const key = (userId: string) => `sonnerie:${userId}`;

export async function loadHabits(userIds: string[]) {
  const rows = await prisma.appSetting.findMany({ where: { key: { in: userIds.map(key) } } });
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  return new Map(userIds.map((id) => [id, parseHabits(byKey.get(key(id)))]));
}

export async function saveHabits(userId: string, h: Habits) {
  const value = JSON.stringify(h);
  await prisma.appSetting.upsert({ where: { key: key(userId) }, create: { key: key(userId), value, updatedBy: "sonnerie" }, update: { value } });
}

export async function learn(userId: string, change: (h: Habits, now: Date) => void) {
  const h = (await loadHabits([userId])).get(userId)!;
  change(h, casablancaNow());
  await saveHabits(userId, h);
}

export const forgetHabits = (userId: string) => prisma.appSetting.deleteMany({ where: { key: key(userId) } });
