"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { resizePhoto } from "@/lib/resize-photo";

type Save = (dataUrl: string | null) => Promise<{ ok: boolean; error?: string }>;

// Photo ajoutée directement : on touche, on prend ou choisit la photo, elle
// est enregistrée aussitôt sur la fiche du membre (et donc sur son badge).
export function PhotoQuick({ photoUrl, initials, save, size = "sm", gradient, removable = true }: { photoUrl: string | null; initials: string; save: Save; size?: "sm" | "lg"; gradient?: string; removable?: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(photoUrl);
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [, start] = useTransition();

  async function pick(file: File) {
    setState("busy");
    try {
      const data = await resizePhoto(file);
      setPreview(data);
      const r = await save(data);
      setState(r.ok ? "done" : "error");
      if (r.ok) start(() => router.refresh());
    } catch {
      setState("error");
    }
  }

  async function remove() {
    setState("busy");
    const r = await save(null);
    if (r.ok) setPreview(null);
    setState(r.ok ? "idle" : "error");
    start(() => router.refresh());
  }

  const lg = size === "lg";
  const frame = lg ? "h-[150px] w-[120px] rounded-2xl" : "h-11 w-11 rounded-full";
  return (
    <div className={lg ? "flex items-center gap-5" : "relative shrink-0"}>
      <button
        type="button"
        onClick={() => input.current?.click()}
        title={preview ? "Changer la photo" : "Ajouter la photo"}
        aria-label={preview ? "Changer la photo" : "Ajouter la photo"}
        className={`group relative shrink-0 overflow-hidden ${frame} ${preview ? "" : "border-2 border-dashed border-ccr-ink/20"}`}
        style={!preview && gradient ? { background: gradient } : undefined}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className={`flex h-full w-full items-center justify-center font-bold ${gradient ? "text-white" : "text-ccr-ink/40"} ${lg ? "text-3xl" : "text-xs"}`}>{initials}</span>
        )}
        <span className={`absolute inset-0 flex items-center justify-center bg-ccr-ink/55 text-white opacity-0 transition-opacity group-hover:opacity-100 ${state === "busy" ? "opacity-100" : ""}`}>
          {state === "busy" ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <svg viewBox="0 0 24 24" className={lg ? "h-7 w-7" : "h-4 w-4"} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zm8 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" /></svg>
          )}
        </span>
      </button>
      {!preview && !lg ? <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-ccr-orange text-[10px] font-black leading-none text-white">+</span> : null}
      {lg ? (
        <div className="min-w-0 text-sm">
          <button type="button" onClick={() => input.current?.click()} disabled={state === "busy"} className="rounded-full bg-ccr-ink px-5 py-2.5 font-semibold text-ccr-cream hover:bg-ccr-ink/85 disabled:opacity-60">
            {state === "busy" ? "Enregistrement…" : preview ? "Changer la photo" : "Ajouter la photo"}
          </button>
          <p className="mt-2 text-xs text-ccr-ink/55">De face, visage bien visible, fond clair. Elle est enregistrée tout de suite.</p>
          {state === "done" ? <p className="mt-1 text-xs font-semibold text-ccr-blue">Photo enregistrée sur le badge.</p> : null}
          {state === "error" ? <p className="mt-1 text-xs font-semibold text-ccr-magenta">La photo n&rsquo;a pas pu être enregistrée. Réessayez.</p> : null}
          {removable && preview && state !== "busy" ? (
            <button type="button" onClick={remove} className="mt-1 block text-xs font-semibold text-ccr-magenta hover:underline">Retirer la photo</button>
          ) : null}
        </div>
      ) : null}
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pick(f); }} />
    </div>
  );
}
