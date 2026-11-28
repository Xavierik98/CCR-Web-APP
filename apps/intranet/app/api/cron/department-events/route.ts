import { NextResponse } from "next/server";
import { notifyDepartmentEvent } from "@/lib/department-events";
import { prisma } from "@ccr/database";

export async function GET(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const days: Array<"SUNDAY" | "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY"> = [
      "SUNDAY",
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
    ];
    const today = new Date();
    const dayOfWeek = days[today.getUTCDay()];

    const events = await prisma.departmentEvent.findMany({
      where: { dayOfWeek, isActive: true },
      include: { department: { include: { memberships: { include: { member: true } } } } },
    });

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
