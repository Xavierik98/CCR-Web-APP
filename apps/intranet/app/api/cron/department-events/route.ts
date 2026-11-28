import { NextResponse } from "next/server";
import { getTodayEvents, notifyDepartmentEvent } from "@/lib/department-events";

// Cron job exécuté quotidiennement à 06:00 UTC (correspond à 06:00 Casablanca)
// Envoie des rappels pour les événements récurrents du jour
export async function GET(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const events = await getTodayEvents();

    const results = await Promise.all(
      events.map((e) =>
        notifyDepartmentEvent({
          id: e.id,
          title: e.title,
          startTime: e.startTime,
          endTime: e.endTime,
          department: e.department,
          notifyLeads: e.notifyLeads,
          notifyAllMembers: e.notifyAllMembers,
        })
      )
    );

    return NextResponse.json({
      ok: true,
      events: events.length,
      results,
    });
  } catch (error) {
    console.error("Erreur cron department-events:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Erreur" }, { status: 500 });
  }
}
