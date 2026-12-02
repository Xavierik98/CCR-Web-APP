"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { remindPledge } from "@/app/(dashboard)/collecte/actions";
import { WA_BUTTON, WhatsAppGlyph } from "./whatsapp-glyph";

// Un clic : WhatsApp s'ouvre avec le message de rappel prêt à envoyer, et la
// relance est notée (date, nombre). L'engagement quitte alors la liste des
// personnes à relancer, l'agenda et les rappels.
export function RemindButton({ pledgeId, href, compact = false }: { pledgeId: string; href: string; compact?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={() => {
        setDone(true);
        start(async () => {
          await remindPledge(pledgeId);
          router.refresh();
        });
      }}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors ${
        compact ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"
      } ${done ? "bg-ccr-ink/5 text-ccr-ink/60" : WA_BUTTON}`}
    >
      <WhatsAppGlyph />
      {done ? (pending ? "Relance notée…" : "Relancé") : "Relancer"}
    </a>
  );
}
