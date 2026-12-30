import type { Metadata } from "next";
import Image from "next/image";
import { Icon } from "../_components/icon";
import { Reveal } from "../_components/reveal";
import { buildWhatsAppLink } from "../_data/whatsapp";
import { SupportForm } from "./_components/support-form";

export const metadata: Metadata = {
  title: "Demande de soutien",
  description: "Demander un soutien alimentaire à l'équipe sociale de CCR Famille Casablanca.",
};

const INTRANET_URL = process.env.NEXT_PUBLIC_INTRANET_URL ?? "https://ccr-famille-intranet.vercel.app";
const PARLER = buildWhatsAppLink("Bonjour, je traverse une période difficile et je préfère vous en parler directement.");

const SUITE = [
  { titre: "Vous nous le dites", texte: "Trois petites questions, rien d'autre.", fond: "bg-ccr-gold text-ccr-ink" },
  { titre: "Nous vous écrivons", texte: "L'équipe sociale vous répond sur WhatsApp.", fond: "bg-ccr-magenta text-white" },
  { titre: "Nous vous aidons", texte: "Denrées et produits de première nécessité, selon le stock.", fond: "bg-ccr-blue text-white" },
];

// Une page calme : à gauche ce qui rassure (qui aide, ce qui se passe après),
// à droite la demande, posée tout de suite sous les yeux.
export default function DemandeDeSoutienPage() {
  return (
    <main className="relative isolate overflow-x-clip bg-[linear-gradient(180deg,#FCE9F1_0%,#FAF9F6_55%)]">
      <span aria-hidden="true" className="dept-halo absolute -left-32 top-0 -z-10 h-[28rem] w-[28rem] rounded-full bg-ccr-pink/40 blur-[120px]" />
      <span aria-hidden="true" className="dept-halo absolute -right-24 top-72 -z-10 h-[26rem] w-[26rem] rounded-full bg-ccr-gold-light/35 blur-[120px] [animation-delay:-8s]" />

      <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1fr_1.12fr] lg:gap-14 lg:pb-24 lg:pt-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h1 className="font-display text-[4.2rem] font-black leading-[0.86] tracking-[-0.045em] sm:text-[6rem] lg:text-[6.6rem]">
            Besoin <span className="block italic text-ccr-magenta">d&rsquo;aide ?</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-ccr-ink/80">
            Une période difficile, cela arrive à tout le monde. Dites-nous ce qui vous manque : votre demande reste entre vous et l&rsquo;équipe sociale.
          </p>

          <div className="relative mt-8 hidden aspect-[16/10] overflow-hidden rounded-[2rem] shadow-[0_40px_80px_-40px_rgba(32,28,22,0.6)] lg:block">
            <Image src="/images/fonds/besoin.jpg" alt="" fill priority sizes="520px" className="object-cover" />
            <div className="absolute left-4 top-4 flex items-center gap-3 rounded-2xl border border-white/60 bg-white/75 p-2.5 pr-5 shadow-lg backdrop-blur-xl">
              <Image src="/images/partenaires/coeur-solidaire-symbole.png" alt="" width={44} height={41} className="h-10 w-10 object-contain" />
              <span className="text-sm font-bold leading-tight">Avec l&rsquo;Association Cœur Solidaire</span>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <SupportForm endpoint={`${INTRANET_URL}/api/soutien`} />
          <a href={PARLER} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-4 rounded-3xl bg-white/70 p-4 ring-1 ring-ccr-ink/[0.07] transition-colors hover:bg-white sm:p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-ccr-sky to-ccr-blue text-white">
              <Icon name="whatsapp" className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">Vous préférez en parler ?</span>
              <span className="block text-sm text-ccr-ink/75">Écrivez-nous directement sur WhatsApp.</span>
            </span>
            <span aria-hidden="true" className="text-xl transition-transform group-hover:translate-x-1">&rarr;</span>
          </a>
        </div>
      </div>

      {/* Ce qui se passe après l'envoi. */}
      <section className="border-t border-ccr-ink/10 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <h2 className="font-display text-3xl font-black md:text-5xl">Et ensuite ?</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {SUITE.map((s, i) => (
              <li key={s.titre}>
                <Reveal delay={i * 100} className="flex gap-4 md:block">
                  <span aria-hidden="true" className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full font-display text-2xl font-black [font-variant-numeric:lining-nums] ${s.fond}`}>{i + 1}</span>
                  <span className="block md:mt-4">
                    <span className="block font-display text-2xl font-bold">{s.titre}</span>
                    <span className="mt-1 block max-w-xs text-ccr-ink/75">{s.texte}</span>
                  </span>
                </Reveal>
              </li>
            ))}
          </ol>
          <p className="mt-10 flex items-center gap-4 border-t border-ccr-ink/10 pt-8 text-sm font-semibold">
            <Image src="/images/partenaires/coeur-solidaire-logo.png" alt="Association Cœur Solidaire" width={120} height={82} className="h-auto w-24" />
            L&rsquo;Association Cœur Solidaire accompagne la communauté dans cette entraide.
          </p>
        </div>
      </section>
    </main>
  );
}
