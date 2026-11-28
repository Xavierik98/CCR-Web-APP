import { NextResponse } from "next/server";
import { prisma } from "@ccr/database";
import { requireUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const created = {
      events: 0,
      members: 0,
    };

    // S'assurer que les événements de base existent
    const departments = await prisma.department.findMany({
      select: { id: true, name: true },
    });

    const louange = departments.find((d) => d.name === "Louange");

    // Louange répétition
    if (louange) {
      const existing = await prisma.departmentEvent.findFirst({
        where: {
          departmentId: louange.id,
          type: "REHEARSAL",
          dayOfWeek: "SATURDAY",
        },
      });

      if (!existing) {
        await prisma.departmentEvent.create({
          data: {
            departmentId: louange.id,
            title: "Répétition du samedi",
            description: "14:30 - 18:30",
            type: "REHEARSAL",
            dayOfWeek: "SATURDAY",
            startTime: "14:30",
            endTime: "18:30",
            notifyAllMembers: true,
            isActive: true,
          },
        });
        created.events++;
      }
    }

    // Service d'ordre nettoyage
    const ordre = departments.find((d) => d.name === "Service d'ordre");
    if (ordre) {
      const existing = await prisma.departmentEvent.findFirst({
        where: {
          departmentId: ordre.id,
          type: "CLEANING",
          dayOfWeek: "SATURDAY",
        },
      });

      if (!existing) {
        await prisma.departmentEvent.create({
          data: {
            departmentId: ordre.id,
            title: "Nettoyage du samedi",
            description: "09:00",
            type: "CLEANING",
            dayOfWeek: "SATURDAY",
            startTime: "09:00",
            notifyAllMembers: true,
            isActive: true,
          },
        });
        created.events++;
      }
    }

    // Créer Divin BOBOZE s'il n'existe pas
    const divinExists = await prisma.member.findFirst({
      where: { firstName: "Divin", lastName: "BOBOZE" },
    });

    if (!divinExists && ordre) {
      const divin = await prisma.member.create({
        data: {
          firstName: "Divin",
          lastName: "BOBOZE",
          email: "divin@ccr-famille.fr",
          phone: "+212613907338",
          category: "MAN",
          memberships: {
            create: {
              departmentId: ordre.id,
              role: "Lead",
            },
          },
        },
      });

      created.members++;
    }

    return NextResponse.json({
      ok: true,
      created,
      message: "Base de données vérifiée",
    });
  } catch (error) {
    console.error("Setup error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 }
    );
  }
}
