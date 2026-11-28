import { NextResponse } from "next/server";
import { prisma } from "@ccr/database";
import { requireUser } from "@/lib/auth";

// API pour vérifier et mettre à jour la structure de la base de données
// Accessible uniquement au super admin
export async function GET(req: Request) {
  try {
    const user = await requireUser();
    if (user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    // Vérifier que les enums et tables existent
    const checks = {
      departmentEvents: null as any,
      config: null as any,
      divinBoboze: null as any,
      events: null as any,
    };

    try {
      const events = await prisma.departmentEvent.count();
      checks.departmentEvents = `✓ ${events} événements trouvés`;
    } catch {
      checks.departmentEvents = "✗ Table DepartmentEvent manquante";
    }

    try {
      const configs = await prisma.config.count();
      checks.config = `✓ ${configs} configurations trouvées`;
    } catch {
      checks.config = "✗ Table Config manquante";
    }

    try {
      const divin = await prisma.member.findFirst({
        where: { firstName: "Divin", lastName: "BOBOZE" },
      });
      checks.divinBoboze = divin ? "✓ Divin BOBOZE trouvé" : "✗ Divin BOBOZE manquant";
    } catch {
      checks.divinBoboze = "✗ Erreur lors de la recherche";
    }

    return NextResponse.json({
      ok: true,
      status: checks,
      instructions: "Si des éléments manquent, les migrations n'ont pas été appliquées. Exécutez les migrations Prisma via la CLI Vercel ou le Management API.",
    });
  } catch (error) {
    console.error("Setup check error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 }
    );
  }
}

// POST : tentative d'insertion des données manquantes
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const created = {
      divin: false,
      louangeRep: false,
      commRep: false,
      events: 0,
    };

    // 1. Créer Divin BOBOZE s'il n'existe pas
    const existing = await prisma.member.findFirst({
      where: { firstName: "Divin", lastName: "BOBOZE" },
    });

    if (!existing) {
      await prisma.member.create({
        data: {
          firstName: "Divin",
          lastName: "BOBOZE",
          phone: "+212 613-907338",
          functions: ["Responsable du Service d'ordre"],
        },
      });
      created.divin = true;
    }

    // 2. Assigner Divin à Service d'ordre
    const divin = await prisma.member.findFirst({
      where: { firstName: "Divin", lastName: "BOBOZE" },
    });
    const ordreDepart = await prisma.department.findFirst({
      where: { name: "Service d'ordre" },
    });

    if (divin && ordreDepart) {
      await prisma.departmentMembership.upsert({
        where: {
          memberId_departmentId: {
            memberId: divin.id,
            departmentId: ordreDepart.id,
          },
        },
        update: { role: "Responsable" },
        create: {
          memberId: divin.id,
          departmentId: ordreDepart.id,
          role: "Responsable",
        },
      });
    }

    // 3. Vérifier et créer les événements s'ils manquent
    const eventCounts = {
      louange: await prisma.departmentEvent.count({
        where: { department: { name: "Louange" } },
      }),
      ordre: await prisma.departmentEvent.count({
        where: { department: { name: "Service d'ordre" } },
      }),
    };

    if (eventCounts.louange === 0 || eventCounts.ordre === 0) {
      const louange = await prisma.department.findFirst({
        where: { name: "Louange" },
      });
      const ordre = await prisma.department.findFirst({
        where: { name: "Service d'ordre" },
      });

      if (louange) {
        // Créer événements Louange
        const repEvent = await prisma.departmentEvent.create({
          data: {
            departmentId: louange.id,
            title: "Répétition Louange",
            type: "REHEARSAL",
            dayOfWeek: "SATURDAY",
            startTime: "14:30",
            endTime: "18:30",
            notifyLeads: true,
          },
        });
        created.events++;

        const prayerEvent = await prisma.departmentEvent.create({
          data: {
            departmentId: louange.id,
            title: "Prière Glad (Louange)",
            type: "PRAYER",
            dayOfWeek: "THURSDAY",
            startTime: "19:00",
            notifyLeads: true,
            notifyAllMembers: true,
          },
        });
        created.events++;
      }

      if (ordre) {
        const cleanEvent = await prisma.departmentEvent.create({
          data: {
            departmentId: ordre.id,
            title: "Nettoyage (Service d'ordre)",
            type: "CLEANING",
            dayOfWeek: "SATURDAY",
            startTime: "09:00",
            endTime: "11:00",
            notifyLeads: true,
            notifyAllMembers: true,
          },
        });
        created.events++;
      }
    }

    return NextResponse.json({
      ok: true,
      created,
      message: "Données de base créées ou déjà existantes",
    });
  } catch (error) {
    console.error("Setup error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 }
    );
  }
}
