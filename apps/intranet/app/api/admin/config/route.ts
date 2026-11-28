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
    const { key, value } = body;

    if (!key || !value) {
      return NextResponse.json(
        { error: "Key et value requis" },
        { status: 400 }
      );
    }

    await prisma.config.upsert({
      where: { key },
      update: {
        value,
        updatedBy: user.id,
        updatedAt: new Date(),
      },
      create: {
        key,
        value,
        label: key,
        updatedBy: user.id,
      },
    });

    return NextResponse.json({ ok: true, message: "Configuré" });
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
      select: { key: true, label: true, updatedAt: true },
    });

    return NextResponse.json({ ok: true, configs });
  } catch (error) {
    console.error("Config GET error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 }
    );
  }
}
