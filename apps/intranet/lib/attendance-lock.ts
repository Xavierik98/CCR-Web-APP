import type { Role } from "@ccr/database";

const dayInCasablanca = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" });

// Une fois le jour du rassemblement passé (heure de Casablanca), le pointage n'est
// plus modifiable, sauf par le super administrateur.
export function isAttendanceLocked(startAt: Date, role: Role) {
  return role !== "SUPER_ADMIN" && dayInCasablanca(new Date()) > dayInCasablanca(startAt);
}

export function isPastDay(day: string, role: Role) {
  return role !== "SUPER_ADMIN" && dayInCasablanca(new Date()) > day;
}
