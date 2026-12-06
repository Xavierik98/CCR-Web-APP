import Image from "next/image";
import type { ReactNode } from "react";
import { Reveal } from "./reveal";
import { RevealText } from "./reveal-text";

// Bandeau photo des pages intérieures : image plein cadre légèrement animée,
// voile sombre pour la lisibilité, teinte aux couleurs du logo, vagues en bas.
const TINTS = {
  gold: "to-ccr-gold/30",
  magenta: "to-ccr-magenta/30",
  sky: "to-ccr-sky/30",
  orange: "to-ccr-orange/30",
} as const;

export function PageHero({
  image,
  eyebrow,
  title,
  subtitle,
  tint = "gold",
  position = "object-center",
  children,
}: {
  image: string;
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  tint?: keyof typeof TINTS;
  position?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-ccr-ink pb-32 pt-20 text-ccr-cream md:pt-28">
      <Image src={image} alt="" fill priority sizes="100vw" className={`animate-slow-zoom object-cover ${position}`} />
      <div aria-hidden="true" className={`absolute inset-0 bg-gradient-to-r from-ccr-ink via-ccr-ink/80 ${TINTS[tint]}`} />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ccr-ink/70 via-transparent to-ccr-ink/30" />
      <div className="relative mx-auto max-w-6xl px-6">
        {eyebrow ? <p className="text-xs font-semibold uppercase tracking-[0.3em] text-ccr-gold-light">{eyebrow}</p> : null}
        <RevealText as="h1" text={title} className="mt-2 font-display text-4xl font-black sm:text-5xl md:text-6xl" />
        {subtitle ? (
          <Reveal delay={250}>
            <p className="mt-4 max-w-xl text-ccr-cream/80">{subtitle}</p>
          </Reveal>
        ) : null}
        {children}
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-20 overflow-hidden">
        <svg viewBox="0 0 2880 80" preserveAspectRatio="none" className="animate-wave-slide-slow absolute bottom-0 left-0 h-full w-[200%] text-ccr-cream/40">
          <path d="M0,45 C360,10 720,80 1440,45 C1800,10 2160,80 2880,45 L2880,80 L0,80 Z" fill="currentColor" />
        </svg>
        <svg viewBox="0 0 2880 80" preserveAspectRatio="none" className="animate-wave-slide absolute bottom-0 left-0 h-full w-[200%] text-ccr-cream">
          <path d="M0,50 C360,80 1080,20 1440,50 C1800,80 2520,20 2880,50 L2880,80 L0,80 Z" fill="currentColor" />
        </svg>
      </div>
    </section>
  );
}
