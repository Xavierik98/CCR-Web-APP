"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { mergeMembers } from "@/lib/members";
import { findAllDuplicates, findFixes, ignorePair } from "@/lib/quality";

const PAGE = "/membres/qualite";

function done(query: string): never {
  revalidatePath("/membres");
  revalidatePath(PAGE);
  redirect(`${PAGE}?${query}`);
}

export async function mergePair(formData: FormData) {
  const user = await requireAccess("membres", "edit");
  const keepId = String(formData.get("keepId") ?? "");
  const removeId = String(formData.get("removeId") ?? "");
  const found = await prisma.member.count({ where: { id: { in: [keepId, removeId] } } });
  // Déjà fusionnée entre-temps par quelqu'un d'autre.
  if (keepId === removeId || found !== 2) done("erreur=absente");
  if ((await mergeMembers(keepId, removeId, user.email)) === "comptes") done("erreur=comptes");
  done("fusion=1");
}

export async function notDuplicates(formData: FormData) {
  const user = await requireAccess("membres", "edit");
  const a = String(formData.get("keepId") ?? "");
  const b = String(formData.get("removeId") ?? "");
  if ((await prisma.member.count({ where: { id: { in: [a, b] } } })) === 2) await ignorePair(a, b, user.email);
  done("ignore=1");
}

// Fusion groupée : seulement les doublons certains, et seulement sur ordre
// du super administrateur (les fiches en trop disparaissent).
export async function mergeAllSure() {
  const user = await requireAccess("membres", "edit");
  if (user.role !== "SUPER_ADMIN") done("erreur=droit");
  const gone = new Set<string>();
  let merged = 0;
  for (const p of (await findAllDuplicates()).filter((x) => x.sure).slice(0, 60)) {
    if (gone.has(p.keep.id) || gone.has(p.remove.id)) continue;
    if ((await mergeMembers(p.keep.id, p.remove.id, user.email)) !== "ok") continue;
    gone.add(p.remove.id);
    merged++;
  }
  done(`fusion=${merged}`);
}

export async function applyFixes() {
  await requireAccess("membres", "edit");
  const fixes = await findFixes();
  for (let i = 0; i < fixes.length; i += 50) {
    await prisma.$transaction(fixes.slice(i, i + 50).map((f) => prisma.member.update({ where: { id: f.id }, data: f.data })));
  }
  done(`corrige=${fixes.length}`);
}
