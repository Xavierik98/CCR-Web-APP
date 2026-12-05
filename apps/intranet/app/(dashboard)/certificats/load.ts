import { prisma } from "@ccr/database";
import QRCode from "qrcode";
import type { CertificateData } from "@/components/certificate-sheet";
import { verifyUrl } from "@/lib/certificates";

export async function toSheet(c: { code: string; recipientName: string; eventName: string; eventDate: Date; mention: string | null; revokedAt: Date | null }): Promise<CertificateData> {
  const verify = verifyUrl(c.code);
  const qrSvg = await QRCode.toString(verify, { type: "svg", margin: 0, color: { dark: "#201C16", light: "#FFFFFF" } });
  return { code: c.code, recipientName: c.recipientName, eventName: c.eventName, eventDate: c.eventDate, mention: c.mention, qrSvg, verify, revoked: !!c.revokedAt };
}

export const findCertificate = (id: string) => prisma.certificate.findUnique({ where: { id } });
