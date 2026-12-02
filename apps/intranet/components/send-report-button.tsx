"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { markReportSent } from "@/app/(dashboard)/presences/actions";
import { WA_BUTTON, WhatsAppGlyph } from "./whatsapp-glyph";

// Ouvre WhatsApp avec le rapport prêt à envoyer au pasteur et note l'envoi.
export function SendReportButton({ eventId, href }: { eventId: string; href: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={() =>
        start(async () => {
          await markReportSent(eventId);
          router.refresh();
        })
      }
      className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold ${WA_BUTTON}`}
    >
      <WhatsAppGlyph />
      {pending ? "Envoi noté…" : "Envoyer au pasteur sur WhatsApp"}
    </a>
  );
}
