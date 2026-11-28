import { NextResponse } from "next/server";
import { prisma } from "@ccr/database";
import { requireUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const body = await req.json();

    // Sauvegarder chaque clé de configuration
    for (const [key, value] of Object.entries(body)) {
      if (typeof value === "string" && value.trim()) {
        await prisma.config.upsert({
          where: { key },
          update: { value, updatedBy: user.id },
          create: { key, value, updatedBy: user.id },
        });
      }
    }

    return NextResponse.json({
      ok: true,
      message: "Configuration sauvegardée",
    });
  } catch (error) {
    console.error("Config error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    if (user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const configs = await prisma.config.findMany({
      where: { key: { startsWith: "whatsapp_group_" } },
      select: { key: true, label: true, updatedAt: true },
    });

    return NextResponse.json({
      ok: true,
      configs,
    });
  } catch (error) {
    console.error("Config GET error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 }
    );
  }
}
