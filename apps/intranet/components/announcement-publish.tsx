"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { markPublished } from "@/app/(dashboard)/annonces/actions";
import { WA_BUTTON, WhatsAppGlyph } from "./whatsapp-glyph";

// Une annonce = un seul message WhatsApp : l'image (ou le MP3) avec le
// texte en légende, jamais séparés.
// - Sur téléphone : le partage envoie UN fichier avec le texte, que WhatsApp
//   place en légende. Le texte est aussi copié, au cas où.
// - Sur ordinateur (WhatsApp Web ou Desktop) : le partage du système sépare
//   le texte et l'image ; on colle donc l'image dans la discussion, ce qui
//   ouvre la zone « Ajouter une légende », puis on y colle le texte.

const safeName = (s: string) => s.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim().slice(0, 80) || "annonce";

async function toFile(url: string, name: string, fallbackType: string) {
  const blob = await (await fetch(url)).blob();
  const type = blob.type || fallbackType;
  const ext = type.startsWith("audio/") ? (url.split("?")[0].split(".").pop() ?? "mp3").toLowerCase() : (type.split("/")[1] ?? "jpg").replace("jpeg", "jpg");
  return new File([blob], `${name}.${ext}`, { type });
}

async function asPng(blob: Blob) {
  if (blob.type === "image/png") return blob;
  const bmp = await createImageBitmap(blob);
  const c = document.createElement("canvas");
  c.width = bmp.width;
  c.height = bmp.height;
  c.getContext("2d")!.drawImage(bmp, 0, 0);
  return new Promise<Blob>((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("png"))), "image/png"));
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ccr-sky to-ccr-blue text-xs font-black text-white">{n}</span>
      <div className="min-w-0 flex-1 pt-0.5 text-sm">{children}</div>
    </li>
  );
}

const ghost = "rounded-full border border-ccr-ink/15 bg-white px-4 py-2 text-sm font-semibold hover:border-ccr-ink disabled:opacity-50";

export function AnnouncementPublish({ id, title, body, images, audioUrl }: { id: string; title: string; body: string; images: string[]; audioUrl?: string | null }) {
  const router = useRouter();
  const [mobile, setMobile] = useState<boolean | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [step, setStep] = useState<"idle" | "confirm" | "error">("idle");
  const [flash, setFlash] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // La pièce jointe principale : l'audio s'il y en a un, sinon la 1re image.
  const media = audioUrl ?? images[0] ?? null;
  const isAudio = !!audioUrl;
  const extras = isAudio ? images : images.slice(1);
  const name = safeName(title);

  useEffect(() => {
    setMobile(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)));
    // Fichier préparé à l'avance : le partage doit suivre le toucher sans attendre.
    if (media) toFile(media, name, isAudio ? "audio/mpeg" : "image/jpeg").then(setFile, () => setLoadError(true));
  }, [media, name, isAudio]);

  const say = (m: string) => {
    setFlash(m);
    setTimeout(() => setFlash(null), 2500);
  };

  async function copyText() {
    try {
      await navigator.clipboard.writeText(body);
      say("Texte copié");
    } catch {
      window.prompt("Copiez le texte :", body);
    }
  }

  async function copyImage() {
    if (!media || isAudio) return;
    try {
      const png = fetch(media).then((r) => r.blob()).then(asPng);
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
      say("Image copiée");
    } catch {
      say("Copie impossible : téléchargez l'image");
    }
  }

  async function shareOnPhone() {
    navigator.clipboard?.writeText(body).catch(() => {});
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        // Un seul fichier + le texte : WhatsApp en fait la légende.
        await navigator.share({ files: [file], text: body });
      } else if (!media && navigator.share) {
        await navigator.share({ text: body });
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(body)}`, "_blank", "noopener");
      }
      setStep("confirm");
    } catch (e) {
      setStep((e as Error).name === "AbortError" ? "idle" : "error");
    }
  }

  async function shareExtra(url: string, i: number) {
    try {
      const f = await toFile(url, `${name} ${i + 2}`, "image/jpeg");
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
    } catch {}
  }

  const download = media ? (
    <a href={media} download={file?.name ?? name} target="_blank" rel="noreferrer" className={ghost}>
      {isAudio ? "Télécharger le MP3" : "Télécharger l'image"}
    </a>
  ) : null;

  return (
    <div className="space-y-4">
      {mobile === null ? null : mobile ? (
        <>
          <button
            type="button"
            onClick={shareOnPhone}
            disabled={!!media && !file && !loadError}
            className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-60 ${WA_BUTTON}`}
          >
            <WhatsAppGlyph />
            {media && !file && !loadError ? `Préparation ${isAudio ? "de l'audio" : "de l'image"}…` : "Publier sur WhatsApp"}
          </button>
          <p className="text-xs text-ccr-ink/60">
            Choisissez WhatsApp, puis le groupe <strong>Annonces</strong> de la communauté.{" "}
            {media ? <>{isAudio ? "Le MP3" : "L'image"} part avec le texte en légende, dans un seul message. </> : null}
            Le texte est aussi copié : si la légende est vide, appuyez longuement dessus puis « Coller ».
          </p>
          {isAudio ? (
            <details className="rounded-2xl bg-ccr-cream px-4 py-3 text-sm">
              <summary className="cursor-pointer font-semibold">Si WhatsApp envoie l&rsquo;audio sans le texte</summary>
              <ol className="mt-3 space-y-3">
                <Step n={1}>{download}</Step>
                <Step n={2}><button type="button" onClick={copyText} className={ghost}>Copier le texte</button></Step>
                <Step n={3}>Dans le groupe Annonces : trombone, <strong>Document</strong>, choisissez le MP3, puis collez le texte dans « Ajouter une légende ».</Step>
              </ol>
            </details>
          ) : null}
        </>
      ) : (
        <ol className="space-y-4 rounded-2xl bg-ccr-cream px-4 py-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-ccr-ink/50">Depuis l&rsquo;ordinateur (WhatsApp Web ou Desktop)</p>
          {media ? (
            isAudio ? (
              <>
                <Step n={1}>{download}</Step>
                <Step n={2}>Dans le groupe <strong>Annonces</strong> : trombone, <strong>Document</strong>, choisissez le MP3 téléchargé.</Step>
                <Step n={3}>
                  <button type="button" onClick={copyText} className={ghost}>Copier le texte</button>
                  <span className="mt-1 block text-ccr-ink/60">Collez-le dans « Ajouter une légende » (Ctrl+V), puis envoyez.</span>
                </Step>
              </>
            ) : (
              <>
                <Step n={1}>
                  <button type="button" onClick={copyImage} className={ghost}>Copier l&rsquo;image</button>
                  <span className="mt-1 block text-ccr-ink/60">Ouvrez le groupe <strong>Annonces</strong> et collez (Ctrl+V) : l&rsquo;image s&rsquo;affiche avec la zone « Ajouter une légende ».</span>
                </Step>
                <Step n={2}>
                  <button type="button" onClick={copyText} className={ghost}>Copier le texte</button>
                  <span className="mt-1 block text-ccr-ink/60">Collez-le dans la légende, puis envoyez : un seul message, image et texte ensemble.</span>
                </Step>
              </>
            )
          ) : (
            <Step n={1}>
              <a href={`https://wa.me/?text=${encodeURIComponent(body)}`} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold ${WA_BUTTON}`}>
                <WhatsAppGlyph />
                Ouvrir WhatsApp avec le texte
              </a>
            </Step>
          )}
          {media && !isAudio ? <p className="text-xs text-ccr-ink/50">La copie ne marche pas ? {download}</p> : null}
        </ol>
      )}

      {extras.length ? (
        <div className="rounded-2xl border border-ccr-ink/10 px-4 py-3 text-sm">
          <p className="font-semibold">Photos en plus ({extras.length})</p>
          <p className="text-xs text-ccr-ink/55">À envoyer après le message principal, sans texte.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {extras.map((src, i) =>
              mobile ? (
                <button key={src} type="button" onClick={() => shareExtra(src, i)} className={ghost}>Photo {i + 2}</button>
              ) : (
                <a key={src} href={src} download target="_blank" rel="noreferrer" className={ghost}>Photo {i + 2}</a>
              ),
            )}
          </div>
        </div>
      ) : null}

      {flash ? <p className="text-sm font-semibold text-ccr-blue">{flash}</p> : null}
      {loadError ? <p className="text-sm text-ccr-magenta">Le fichier n&rsquo;a pas pu être préparé : utilisez « Télécharger », puis joignez-le dans WhatsApp.</p> : null}
      {step === "error" ? <p className="text-sm text-ccr-magenta">Le partage n&rsquo;a pas pu s&rsquo;ouvrir : téléchargez le fichier et copiez le texte.</p> : null}

      {step === "confirm" || step === "error" || mobile === false ? (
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
