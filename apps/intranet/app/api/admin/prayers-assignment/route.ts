import { NextResponse } from "next/server";
import { prisma } from "@ccr/database";
import { requireUser } from "@/lib/auth";

type DayOfWeek = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY";

const PRAYER_LEADS = {
  MONDAY: "Ancien", // Aimée Balossa
  TUESDAY: "Responsable de la jeunesse", // Jude NDJINGA
  WEDNESDAY: "Apôtre", // Arsène KIFILA
  THURSDAY: "Responsable du Service d'ordre", // Divin BOBOZE
  FRIDAY: "Responsable de la trésorerie", // NEKALO
};

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    if (user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const prayerEvents = await prisma.departmentEvent.findMany({
      where: {
        type: "PRAYER",
        startTime: "00:00",
        dayOfWeek: { in: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"] as DayOfWeek[] },
      },
      include: {
        department: true,
      },
    });

    return NextResponse.json({
      ok: true,
      events: prayerEvents,
      assignments: PRAYER_LEADS,
    });
  } catch (error) {
    console.error("Prayer GET error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const created = {
      events: 0,
    };

    // Les 5 prières (lun-ven à minuit) sont assignées à différents responsables
    // Pour l'instant on juste s'assure qu'elles existent avec les bonnes descriptions
    const days: DayOfWeek[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];

    for (const day of days) {
      const existing = await prisma.departmentEvent.findFirst({
        where: {
          dayOfWeek: day,
          type: "PRAYER",
          startTime: "00:00",
        },
      });

      if (!existing) {
        // Trouver un département pour cette prière
        const deptName = "Communication & Digital"; // Par défaut

        const dept = await prisma.department.findFirst({
          where: { name: deptName },
        });

        if (dept) {
          await prisma.departmentEvent.create({
            data: {
              departmentId: dept.id,
              title: `Prière de minuit - ${day}`,
              type: "PRAYER",
              dayOfWeek: day,
              startTime: "00:00",
              description: `Responsable: ${PRAYER_LEADS[day]}`,
              notifyLeads: true,
            },
          });
          created.events++;
        }
      }
    }

    return NextResponse.json({
      ok: true,
      created,
      message: "Prières assignées aux responsables",
    });
  } catch (error) {
    console.error("Prayer POST error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 }
    );
  }
}
