import { NextResponse } from "next/server";
import { prisma } from "@ccr/database";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const { firstName, lastName, email, phone, department, whatsappNumber } = body;

    // Validation basique
    if (!firstName || !lastName) {
      return NextResponse.json({ error: "Prénom et nom requis" }, { status: 400 });
    }

    // Chercher ou créer un membre existant
    let member = null;

    if (email) {
      member = await prisma.member.findFirst({
        where: { email },
      });
    } else if (phone) {
      member = await prisma.member.findFirst({
        where: { phone },
      });
    }

    if (member) {
      // Mise à jour du membre existant
      await prisma.member.update({
        where: { id: member.id },
        data: {
          firstName,
          lastName,
          email: email || member.email,
          phone: phone || member.phone,
          updatedAt: new Date(),
        },
      });

      // Si un numéro WhatsApp est fourni, le sauvegarder dans Config
      if (whatsappNumber && department) {
        const configKey = `whatsapp_group_${department}`;
        await prisma.config.upsert({
          where: { key: configKey },
          update: { value: whatsappNumber },
          create: { key: configKey, value: whatsappNumber, label: `Groupe WhatsApp ${department}` },
        });
      }

      return NextResponse.json({
        ok: true,
        message: "Mise à jour effectuée",
      });
    } else {
      // Créer un nouveau membre s'il ne s'agit que d'une collecte de données
      // (utile pour les visiteurs qui remplissent le formulaire sans compte)
      const newMember = await prisma.member.create({
        data: {
          firstName,
          lastName,
          email: email || null,
          phone: phone || null,
          createdAt: new Date(),
        },
      });

      // Sauvegarder le numéro WhatsApp si fourni
      if (whatsappNumber && department) {
        const configKey = `whatsapp_group_${department}`;
        await prisma.config.upsert({
          where: { key: configKey },
          update: { value: whatsappNumber },
          create: { key: configKey, value: whatsappNumber, label: `Groupe WhatsApp ${department}` },
        });
      }

      return NextResponse.json({
        ok: true,
        message: "Enregistrement effectué",
        memberId: newMember.id,
      });
    }
  } catch (error) {
    console.error("Erreur update-member:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
