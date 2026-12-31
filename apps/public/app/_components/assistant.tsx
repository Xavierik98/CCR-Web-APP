"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ACCUEIL, QUESTIONS, repondre, type Reponse } from "../_data/questions";
import { buildWhatsAppLink } from "../_data/whatsapp";
import { Icon } from "./icon";

type Message = { de: "visiteur"; texte: string } | ({ de: "site" } & Reponse);

const BIENVENUE: Message = { de: "site", texte: "Bonjour ! Posez votre question, ou touchez-en une ci-dessous : je réponds tout de suite.", suite: ACCUEIL };

// « Une question ? » : les questions fréquentes, sous forme de discussion.
// Réponses automatiques tirées des informations du site ; au-delà, une personne
// répond sur WhatsApp, avec la question déjà écrite.
export function Assistant() {
  const [open, setOpen] = useState(false);
  // Donner, demander de l'aide : sur téléphone, rien ne se pose sur le formulaire.
  const discret = ["/faire-un-don", "/demande-de-soutien"].includes(usePathname());
  const [messages, setMessages] = useState<Message[]>([BIENVENUE]);
  const [ecrit, setEcrit] = useState(false);
  const [texte, setTexte] = useState("");
  const fil = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLInputElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  // La dernière question posée reste en haut du fil, sa réponse dessous.
  useEffect(() => {
    const f = fil.current;
    if (!f || !open) return;
    const q = f.querySelectorAll<HTMLElement>("[data-question]");
    const last = q[q.length - 1];
    f.scrollTo({ top: last ? last.offsetTop - 12 : 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [messages, ecrit, open]);
  useEffect(() => {
    if (!open) return;
    // Clavier d'ordinateur seulement : sur téléphone, il cacherait les réponses.
    if (window.matchMedia("(hover: hover)").matches) champ.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      bouton.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const demander = (question: string, id?: string) => {
    const q = question.trim();
    if (!q || ecrit) return;
    const r: Reponse =
      (id ? QUESTIONS.find((x) => x.id === id)?.reponse() : repondre(q)) ?? {
        texte: "Je n'ai pas cette réponse, mais quelqu'un de l'équipe l'aura. Votre question est déjà écrite, il ne reste qu'à l'envoyer.",
        liens: [{ href: buildWhatsAppLink(`Bonjour CCR Famille, j'ai une question : ${q}`), label: "Poser ma question sur WhatsApp" }],
        suite: ACCUEIL.slice(0, 3),
      };
    setTexte("");
    setMessages((m) => [...m, { de: "visiteur", texte: q }]);
    setEcrit(true);
    timer.current = setTimeout(() => {
      setEcrit(false);
      setMessages((m) => [...m, { de: "site", ...r }]);
    }, 650);
  };

  return (
    <div className={`print:hidden ${discret ? "max-lg:hidden" : ""}`}>
      {open ? (
        <section
          id="assistant"
          role="dialog"
          aria-label="Vos questions"
          className="assistant-in fixed inset-x-3 bottom-[5.25rem] z-50 flex h-[min(34rem,calc(100dvh-7rem))] flex-col overflow-hidden rounded-[2rem] bg-ccr-cream shadow-[0_40px_100px_-30px_rgba(32,28,22,0.7)] ring-1 ring-ccr-ink/10 sm:inset-x-auto sm:left-5 sm:w-[25rem]"
        >
          <header className="flex items-center gap-3 bg-ccr-ink px-4 py-3.5 text-ccr-cream">
            <Image src="/icon.png" alt="" width={44} height={44} className="h-11 w-11 rounded-2xl" />
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-black leading-tight">Vos questions</h2>
              <p className="text-xs text-ccr-cream/75">Réponses automatiques, tout de suite</p>
            </div>
            <button type="button" onClick={() => { setOpen(false); bouton.current?.focus(); }} aria-label="Fermer" className="flex h-10 w-10 items-center justify-center rounded-full text-2xl leading-none hover:bg-white/10">&times;</button>
          </header>
          <span aria-hidden="true" className="h-1 shrink-0 bg-ccr-spectrum" />

          <div ref={fil} role="log" aria-live="polite" className="relative flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
            {messages.map((m, i) =>
              m.de === "visiteur" ? (
                <p key={i} data-question className="assistant-msg ml-auto w-fit max-w-[85%] break-words rounded-3xl rounded-br-lg bg-ccr-blue px-4 py-2.5 text-sm font-medium text-white">{m.texte}</p>
              ) : (
                <div key={i} className="assistant-msg max-w-[92%]">
                  <p className="w-fit whitespace-pre-line rounded-3xl rounded-bl-lg bg-white px-4 py-3 text-sm leading-relaxed shadow-sm ring-1 ring-ccr-ink/[0.06]">{m.texte}</p>
                  {m.liens?.length ? (
                    <p className="mt-2 flex flex-wrap gap-2">
                      {m.liens.map((l) =>
                        l.href.startsWith("/") ? (
                          <Link key={l.href} href={l.href} onClick={() => window.matchMedia("(max-width: 639px)").matches && setOpen(false)} className="rounded-full bg-ccr-gold px-4 py-2 text-sm font-bold text-ccr-ink transition-colors hover:bg-ccr-gold-light">{l.label}</Link>
                        ) : (
                          <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="rounded-full bg-ccr-gold px-4 py-2 text-sm font-bold text-ccr-ink transition-colors hover:bg-ccr-gold-light">{l.label}</a>
                        ),
                      )}
                    </p>
                  ) : null}
                  {/* Questions suivantes, sous la dernière réponse seulement. */}
                  {m.suite && i === messages.length - 1 && !ecrit ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {m.suite.map((id) => {
                        const q = QUESTIONS.find((x) => x.id === id);
                        return q ? (
                          <button key={id} type="button" onClick={() => demander(q.label, id)} className="rounded-full border border-ccr-blue/40 bg-white px-3.5 py-2 text-left text-sm font-semibold text-ccr-ink transition-colors hover:border-ccr-blue hover:bg-ccr-blue hover:text-white">{q.label}</button>
                        ) : null;
                      })}
                    </div>
                  ) : null}
                </div>
              ),
            )}
            {ecrit ? (
              <p role="status" aria-label="Réponse en cours" className="flex w-fit gap-1.5 rounded-3xl rounded-bl-lg bg-white px-4 py-4 shadow-sm ring-1 ring-ccr-ink/[0.06]">
                {["bg-ccr-sky", "bg-ccr-magenta", "bg-ccr-gold"].map((c, i) => (
                  <span key={c} className={`assistant-point h-2 w-2 rounded-full ${c}`} style={{ animationDelay: `${i * 140}ms` }} />
                ))}
              </p>
            ) : null}
            {/* Place pour que la question remonte en haut du fil. */}
            {messages.length > 1 ? <div aria-hidden="true" className="h-24" /> : null}
          </div>

          <form
            className="flex items-center gap-2 border-t border-ccr-ink/10 bg-white p-3"
            onSubmit={(e) => {
              e.preventDefault();
              demander(texte);
            }}
          >
            <input ref={champ} value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={200} autoComplete="off" aria-label="Votre question" placeholder="Écrivez votre question" className="min-w-0 flex-1 rounded-full bg-ccr-cream px-4 py-3 text-base outline-none ring-1 ring-ccr-ink/10 focus:ring-2 focus:ring-ccr-blue" />
            <button type="submit" disabled={!texte.trim() || ecrit} aria-label="Envoyer" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ccr-ink text-xl text-ccr-cream transition-colors enabled:hover:bg-ccr-blue disabled:opacity-40">&uarr;</button>
          </form>
          <a href={buildWhatsAppLink("Bonjour CCR Famille, j'ai une question.")} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 bg-white pb-3 text-xs font-semibold text-ccr-ink/75 hover:text-ccr-blue">
            <Icon name="whatsapp" className="h-4 w-4" /> Parler à quelqu&rsquo;un sur WhatsApp
          </a>
        </section>
      ) : null}

      <button
        ref={bouton}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="assistant"
        aria-label={open ? "Fermer les questions" : "Une question ?"}
        className="fixed bottom-5 left-5 z-50 flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-ccr-blue to-[#2f5a94] px-3.5 text-sm font-semibold text-white shadow-lg shadow-ccr-blue/30 transition-transform hover:-translate-y-0.5"
      >
        <Icon name="chat" className="h-5 w-5" />
        <span className="hidden md:inline">{open ? "Fermer" : "Une question ?"}</span>
      </button>
    </div>
  );
}
