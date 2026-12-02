import { prisma, type Role } from "@ccr/database";
import webpush from "web-push";
import { ROLE_LABELS, canEdit, canView, type Module } from "./auth";

// Notifications push : l'alerte arrive sur le téléphone ou l'ordinateur même
// quand l'intranet est fermé, avec la sonnerie du système.
const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const SUBJECT = process.env.VAPID_SUBJECT ?? "https://ccr-famille-intranet.vercel.app";

export type PushPayload = { title: string; body: string; href: string; tag?: string };

export async function pushToUsers(userIds: (string | null | undefined)[], payload: PushPayload) {
  const ids = [...new Set(userIds.filter((x): x is string => !!x))];
  if (!PUBLIC_KEY || !PRIVATE_KEY || !ids.length) return;
  try {
    const subs = await prisma.pushSubscription.findMany({ where: { userId: { in: ids } } });
    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), {
            vapidDetails: { subject: SUBJECT, publicKey: PUBLIC_KEY, privateKey: PRIVATE_KEY },
            TTL: 24 * 3600,
            urgency: "high",
            timeout: 5000,
          });
        } catch (e) {
          // Appareil désabonné ou abonnement expiré : on l'oublie.
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await prisma.pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
        }
      }),
    );
  } catch {
    // Une notification ratée ne doit jamais bloquer l'action en cours.
  }
}

// Tous les comptes dont le rôle voit (ou modifie) une rubrique.
export async function pushToModule(module: Module, payload: PushPayload, level: "view" | "edit" = "view") {
  const roles = (Object.keys(ROLE_LABELS) as Role[]).filter((r) => (level === "edit" ? canEdit(r, module) : canView(r, module)));
  try {
    const users = await prisma.user.findMany({ where: { role: { in: roles } }, select: { id: true } });
    await pushToUsers(users.map((u) => u.id), payload);
  } catch {}
}

// Nouvelle tâche dans « Mes tâches ».
export function pushTask(userIds: (string | null | undefined)[], title: string) {
  return pushToUsers(userIds, { title: "Nouvelle tâche pour vous", body: title, href: "/mes-taches" });
}
