import type { CollectionService } from "@ccr/database";

export const SERVICE_LABELS: Record<CollectionService, string> = {
  SUNDAY: "Dimanche (rassemblement dominical)",
  TUESDAY: "Mardi (intercession)",
  FRIDAY: "Vendredi (rassemblement de délivrance)",
  OTHER: "Autre rassemblement ou événement",
};

// Rassemblement proposé selon le jour de la semaine (heure de Casablanca).
export function serviceForDate(d = new Date()): CollectionService {
  const day = d.toLocaleDateString("en-US", { weekday: "short", timeZone: "Africa/Casablanca" });
  return day === "Sun" ? "SUNDAY" : day === "Tue" ? "TUESDAY" : day === "Fri" ? "FRIDAY" : "OTHER";
}

export const mad = (n: number) => `${n.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} MAD`;

export function monthKey(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" }).slice(0, 7);
}

export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  return { gte: new Date(Date.UTC(y, m - 1, 1)), lt: new Date(Date.UTC(y, m, 1)) };
}

export function lastMonths(n: number, from = new Date()) {
  const [y, m] = monthKey(from).split("-").map(Number);
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1 - i, 15)).toISOString().slice(0, 7));
}

export const monthLabel = (month: string) => new Date(`${month}-15T12:00:00Z`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
