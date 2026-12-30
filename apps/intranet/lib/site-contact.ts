import { prisma } from "@ccr/database";
import { waNumber } from "./pledges";

// La personne qui reçoit les messages WhatsApp du site public. Son numéro est
// lu dans sa fiche membre au moment du clic : il n'est écrit ni dans le code
// ni dans les pages du site.
const KEY = "site.whatsapp.membre";
const DEFAULT_NAME = ["marie", "france"];

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const select = { id: true, firstName: true, lastName: true, phone: true, memberships: { select: { role: true, department: { select: { name: true } } } } } as const;

export const reachable = (phone: string | null | undefined) => {
  const n = phone ? waNumber(phone) : "";
  return n.length >= 10 && n.length <= 15 ? n : null;
};

export async function siteContact() {
  const chosen = await prisma.appSetting.findUnique({ where: { key: KEY } });
  if (chosen) {
    const m = await prisma.member.findUnique({ where: { id: chosen.value }, select });
    if (m && reachable(m.phone)) return { member: m, chosen: true };
  }
  // Sans choix enregistré : Marie France, responsable de l'Écodim.
  const named = (
    await prisma.member.findMany({
      where: { phone: { not: null }, NOT: { category: "CHILD" }, OR: [{ firstName: { contains: "marie", mode: "insensitive" } }, { lastName: { contains: "marie", mode: "insensitive" } }] },
      select,
    })
  ).filter((m) => {
    const words = plain(`${m.firstName} ${m.lastName}`).split(/[^a-z]+/);
    return DEFAULT_NAME.every((w) => words.includes(w)) && reachable(m.phone);
  });
  const ecodim = named.filter((m) => m.memberships.some((d) => plain(d.department.name).includes("codim")));
  const pick = named.length === 1 ? named[0] : ecodim.length === 1 ? ecodim[0] : null;
  return pick ? { member: pick, chosen: false } : null;
}

export async function setSiteContact(memberId: string, by: string) {
  await prisma.appSetting.upsert({ where: { key: KEY }, create: { key: KEY, value: memberId, updatedBy: by }, update: { value: memberId, updatedBy: by } });
}
