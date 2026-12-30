"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { ensurePasskeyTable } from "@/lib/passkeys";

// Retirer une clé (téléphone perdu, changé) : uniquement les siennes.
export async function removePasskey(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  await ensurePasskeyTable();
  await prisma.passkey.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/securite");
}
