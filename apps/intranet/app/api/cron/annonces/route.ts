import { sendDueReminders } from "@/lib/announcements";

export const dynamic = "force-dynamic";

// Appelé toutes les 5 minutes par la base (pg_cron) et chaque jour par Vercel :
// prévient le responsable Communication des annonces arrivées à l'heure.
export async function GET(request: Request) {
  const token = process.env.ANNOUNCE_CRON_TOKEN;
  const secret = process.env.CRON_SECRET;
  const fromVercel = (request.headers.get("user-agent") ?? "").startsWith("vercel-cron");
  const ok =
    (!!token && request.headers.get("x-cron-token") === token) ||
    (secret ? request.headers.get("authorization") === `Bearer ${secret}` : fromVercel);
  if (!ok) return new Response("Accès refusé", { status: 401 });
  return Response.json({ rappels: await sendDueReminders() });
}
