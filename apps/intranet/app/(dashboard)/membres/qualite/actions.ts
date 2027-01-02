"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { mergeMembers } from "@/lib/members";
import { levelOf, syncPosts, withPosts } from "@/lib/posts";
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
  // Une personne inscrite trois ou quatre fois demande plusieurs passages :
  // les paires sont recalculées après chaque série de fusions.
  let merged = 0;
  for (let pass = 0; pass < 4 && merged < 60; pass++) {
    const touched = new Set<string>();
    const before = merged;
    for (const p of (await findAllDuplicates()).filter((x) => x.sure)) {
      if (merged >= 60 || touched.has(p.keep.id) || touched.has(p.remove.id)) continue;
      if ((await mergeMembers(p.keep.id, p.remove.id, user.email)) !== "ok") continue;
      touched.add(p.keep.id);
      touched.add(p.remove.id);
      merged++;
    }
    if (merged === before) break;
  }
  done(`fusion=${merged}`);
}

// Postes : les fiches reprennent le rôle réel de chacun dans son département.
export async function applyPosts() {
  await requireAccess("membres", "edit");
  await requireAccess("departements", "edit");
  const n = await syncPosts();
  revalidatePath("/departements");
  revalidatePath("/badges");
  done(`postes=${n}#postes`);
}

// Une fiche annonce une responsabilité qu'aucun département ne connaît : on
// nomme la personne dans le bon département, ou on retire la mention.
export async function settlePost(formData: FormData) {
  await requireAccess("membres", "edit");
  await requireAccess("departements", "edit");
  const memberId = String(formData.get("memberId") ?? "");
  const claim = String(formData.get("claim") ?? "");
  const member = await prisma.member.findUnique({ where: { id: memberId }, select: { functions: true } });
  if (!member?.functions.includes(claim)) done("postes=0#postes");
  if (formData.get("choix") === "nommer") {
    const departmentId = String(formData.get("departmentId") ?? "");
    const level = levelOf(claim);
    if (level === "member" || !(await prisma.department.findUnique({ where: { id: departmentId }, select: { id: true } }))) done("erreur=departement#postes");
    const role = level === "lead" ? "Responsable" : "Adjoint";
    await withPosts([memberId], () =>
      prisma.departmentMembership.upsert({
        where: { memberId_departmentId: { memberId, departmentId } },
        create: { memberId, departmentId, role, serves: true },
        update: { role },
      }),
    );
  } else {
    await prisma.member.update({ where: { id: memberId }, data: { functions: member!.functions.filter((f) => f !== claim) } });
  }
  revalidatePath("/departements");
  revalidatePath("/badges");
  done("postes=1#postes");
}

export async function applyFixes() {
  await requireAccess("membres", "edit");
  const fixes = await findFixes();
  for (let i = 0; i < fixes.length; i += 50) {
    await prisma.$transaction(fixes.slice(i, i + 50).map((f) => prisma.member.update({ where: { id: f.id }, data: f.data })));
  }
  done(`corrige=${fixes.length}`);
}
