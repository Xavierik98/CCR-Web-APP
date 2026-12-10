import { cronAuthorized } from "@/lib/cron-auth";
import { sendDueReminders } from "@/lib/announcements";

export const dynamic = "force-dynamic";

// Appelé toutes les 5 minutes par la base (pg_cron) et chaque jour par Vercel :
// prévient le responsable Communication des annonces arrivées à l'heure.
export async function GET(request: Request) {
  if (!cronAuthorized(request, { allowToken: true })) return new Response("Accès refusé", { status: 401 });
  return Response.json({ rappels: await sendDueReminders() });
}
