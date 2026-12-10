import { cronAuthorized } from "@/lib/cron-auth";
import { assignRelances, lastSundayId, sundayStats } from "@/lib/attendance-stats";

export const dynamic = "force-dynamic";

// Lundi matin (voir vercel.json) : les relances des habitués absents dimanche
// sont attribuées aux responsables de suivi (ou au pasteur), une seule fois.
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return new Response("Accès refusé", { status: 401 });
  const id = lastSundayId(await sundayStats());
  if (!id) return Response.json({ attribue: 0, raison: "aucun dimanche pointé" });
  return Response.json(await assignRelances(id));
}
