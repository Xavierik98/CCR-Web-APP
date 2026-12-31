import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActualiteMedia } from "../../_components/actualite-media";
import { PageHero } from "../../_components/page-hero";
import { getCampagne, periode } from "../../_data/engagements";
import { PledgeForm } from "./_components/pledge-form";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const c = await getCampagne((await params).id);
  return { title: c ? `Engagement : ${c.nom}` : "Engagement", robots: { index: false } };
}

// Formulaire d'engagement d'une campagne, envoyé par la trésorerie (lien ou QR code).
export default async function EngagementPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ montant?: string }> }) {
  // Montant déjà choisi sur la page « Faire un don ».
  const choisi = String((await searchParams).montant ?? "");
  const montant = /^[1-9]\d{0,6}$/.test(choisi) ? choisi : undefined;
  const c = await getCampagne((await params).id);
  if (!c) notFound();
  const media = c.image || c.video;

  return (
    <main className="bg-ccr-cream">
      <PageHero
        image={c.mensuel ? "/images/fonds/engagement.jpg" : "/images/fonds/don.jpg"}
        tint={c.mensuel ? "magenta" : "gold"}
        position={c.mensuel ? "object-center" : "object-[50%_60%]"}
        eyebrow={c.mensuel ? "Engagement mensuel" : "Prendre un engagement"}
        title={c.nom}
        subtitle={
          <>
            <span className="block text-sm text-ccr-cream/70">{periode(c)}</span>
            {c.description ? <span className="mt-2 block whitespace-pre-line">{c.description}</span> : null}
          </>
        }
      />
      <div className="relative z-10 mx-auto -mt-16 max-w-2xl space-y-5 px-4 pb-16 sm:px-6">
        {media ? (
          <div className="relative aspect-[16/9] overflow-hidden rounded-3xl bg-ccr-ink shadow-xl">
            <ActualiteMedia article={{ slug: c.id, titre: c.nom, texte: "", date: c.debut, image: c.image, video: c.video, portrait: Boolean(c.image && !c.video) }} sizes="(min-width: 768px) 672px, 100vw" />
          </div>
        ) : null}
        <div className="rounded-3xl border border-white/70 bg-white p-5 shadow-[0_20px_60px_-30px_rgba(32,28,22,0.35)] sm:p-8">
          <h2 className="font-display text-xl font-bold">Mon engagement</h2>
          <p className="mt-1 text-sm text-ccr-ink/60">
            {c.mensuel
              ? "Indiquez le montant que vous souhaitez donner chaque mois. La trésorerie vous enverra un petit rappel mensuel sur WhatsApp."
              : "Indiquez vos coordonnées et le montant que vous souhaitez donner."}
          </p>
          <div className="mt-5">
            <PledgeForm id={c.id} mensuel={c.mensuel} nom={c.nom} montant={montant} />
          </div>
        </div>
        <p className="text-center text-xs text-ccr-ink/50">
          <Link href="/engagement" className="font-semibold text-ccr-magenta hover:underline">Voir toutes les campagnes</Link>
        </p>
      </div>
    </main>
  );
}
