import { prisma } from "@ccr/database";
import { randomInt } from "node:crypto";

// Certificats vérifiables : code court lisible (sans 0/O ni 1/I) et adresse
// publique de vérification sur le site.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ccr-famille-public.vercel.app";
export const verifyUrl = (code: string) => `${SITE_URL}/certificats/${code}`;

export async function newCertificateCode(eventName: string, date: Date) {
  const initials = eventName.normalize("NFD").replace(/[^A-Za-z ]/g, "").split(/\s+/).filter(Boolean).map((w) => w[0]!.toUpperCase()).join("").slice(0, 4) || "CCR";
  for (;;) {
    const rand = Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
    const code = `${initials}${String(date.getUTCFullYear()).slice(2)}-${rand}`;
    if (!(await prisma.certificate.findUnique({ where: { code }, select: { id: true } }))) return code;
  }
}
