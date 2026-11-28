import { NextResponse } from "next/server";
import { prisma } from "@ccr/database";
import { requireUser } from "@/lib/auth";

const INVALID_DEPARTMENTS = [
  "Fils d'Abraham",
  "Fortuné",
  "Grace Emmanuelle",
  "Jonathan",
  "Les femmes",
  "Samuel",
  "Organisation",
  "Ecodim",
];

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    // Supprimer les mauvaises entrées
    const deleted = await prisma.department.deleteMany({
      where: { name: { in: INVALID_DEPARTMENTS } },
    });

    // S'assurer que les vrais départements sont corrects
    const validDepts = [
      "Louange",
      "Communication & Digital",
      "Finances",
      "Social",
      "Service d'ordre",
      "JCCR",
      "Trésorerie",
      "Partenariat",
      "Responsables des églises de maison",
      "Intercession",
    ];

    const remaining = await prisma.department.findMany({
      select: { id: true, name: true },
    });

    const toDelete = remaining.filter((d) => !validDepts.includes(d.name));

    if (toDelete.length > 0) {
      await prisma.department.deleteMany({
        where: { id: { in: toDelete.map((d) => d.id) } },
      });
    }

    // Nettoyer les titres : retirer "Maman", "Soeur", "Frère", "Papa"
    const invalidTitles = ["Maman", "Soeur", "Frère", "Papa"];
    const updatedMembers = await prisma.member.updateMany({
      where: { title: { in: invalidTitles } },
      data: { title: null },
    });

    // Corriger Arsène KIFILA en "Assistant Pasteur"
    await prisma.member.updateMany({
      where: { firstName: "Arsène", lastName: "KIFILA" },
      data: { title: "Assistant Pasteur" },
    });

    return NextResponse.json({
      ok: true,
      deleted: deleted.count + toDelete.length,
      remaining: validDepts.length,
      titlesRemoved: updatedMembers.count,
      message: `Nettoyage terminé : ${deleted.count + toDelete.length} départements supprimés, ${updatedMembers.count} titres nettoyés`,
    });
  } catch (error) {
    console.error("Cleanup error:", error);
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

    const departments = await prisma.department.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });

    const invalid = departments.filter((d) =>
      INVALID_DEPARTMENTS.includes(d.name)
    );

    return NextResponse.json({
      ok: true,
      total: departments.length,
      valid: departments.length - invalid.length,
      invalid: invalid.map((d) => d.name),
      departments: departments.map((d) => d.name),
    });
  } catch (error) {
    console.error("Cleanup GET error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 }
    );
  }
}
