"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { markPublished } from "@/app/(dashboard)/annonces/actions";
import { WA_BUTTON, WhatsAppGlyph } from "./whatsapp-glyph";

// Publication en deux touches : le téléphone ouvre le partage avec le texte
// et les photos déjà joints, on choisit le canal d'annonces de la communauté
// dans WhatsApp, puis on confirme ici que c'est publié.
export function AnnouncementPublish({ id, body, images, audioUrl }: { id: string; body: string; images: string[]; audioUrl?: string | null }) {
  const router = useRouter();
  const [step, setStep] = useState<"idle" | "sharing" | "confirm" | "error">("idle");
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  async function share() {
    setStep("sharing");
    try {
      const files = await Promise.all(
        [...images, ...(audioUrl ? [audioUrl] : [])].map(async (url, i) => {
          const blob = await (await fetch(url)).blob();
          const audio = blob.type.startsWith("audio/");
          const ext = audio ? (url.split("?")[0].split(".").pop() ?? "mp3") : (blob.type.split("/")[1] ?? "jpg").replace("jpeg", "jpg");
          return new File([blob], audio ? `predication-ccr.${ext}` : `annonce-${i + 1}.${ext}`, { type: blob.type || (audio ? "audio/mpeg" : "image/jpeg") });
        }),
      );
      if (files.length && navigator.canShare?.({ files })) {
        await navigator.share({ files, text: body });
      } else if (navigator.share) {
        await navigator.share({ text: body });
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(body)}`, "_blank", "noopener");
      }
      setStep("confirm");
    } catch (e) {
      // Partage annulé : on revient simplement au départ.
      setStep((e as Error).name === "AbortError" ? "idle" : "error");
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={share} disabled={step === "sharing"} className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-60 ${WA_BUTTON}`}>
          <WhatsAppGlyph />
          {step === "sharing" ? "Préparation des fichiers…" : "Publier sur WhatsApp"}
        </button>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(body);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {}
          }}
          className="rounded-full border border-ccr-ink/15 bg-white px-5 py-3 text-sm font-semibold hover:border-ccr-ink"
        >
          {copied ? "Texte copié" : "Copier le texte"}
        </button>
      </div>
      <p className="text-xs text-ccr-ink/55">
        Sur le téléphone : touchez « Publier sur WhatsApp », choisissez WhatsApp puis le groupe <strong>Annonces</strong> de la communauté, et envoyez.
        {images.length || audioUrl ? " Si le texte n'apparaît pas avec les fichiers, collez-le ensuite (« Copier le texte »)." : ""}
      </p>
      {step === "error" ? <p className="text-sm text-ccr-magenta">Le partage n&rsquo;a pas pu s&rsquo;ouvrir : copiez le texte et téléchargez les photos ci-dessous.</p> : null}
      {step === "confirm" || step === "error" ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => start(async () => { await markPublished(id); router.refresh(); })}
          className="rounded-full bg-ccr-ink px-5 py-2.5 text-sm font-semibold text-ccr-cream hover:bg-ccr-ink/85 disabled:opacity-60"
        >
          {pending ? "Enregistrement…" : "C'est publié"}
        </button>
      ) : (
        <button type="button" onClick={() => setStep("confirm")} className="text-xs font-semibold text-ccr-ink/50 hover:text-ccr-ink">
          Déjà publiée autrement ? La marquer comme publiée
        </button>
      )}
    </div>
  );
}
