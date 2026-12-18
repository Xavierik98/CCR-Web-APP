import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GCD_VERIFY_URL, normalizeCode, verifyCertificate } from "../verify";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vérification de certificat", robots: { index: false, follow: false } };

const day = (d: string) => new Date(d.length === 10 ? `${d}T12:00:00Z` : d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// Résultat de la vérification (ouvert par le QR code du certificat).
export default async function VerificationPage({ params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode(decodeURIComponent((await params).code));
  // Certificat du Gospel Culture Day : vérifié sur l'interface officielle.
  if (/^GCD26-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) redirect(`${GCD_VERIFY_URL}?code=${encodeURIComponent(code)}`);
  const r = await verifyCertificate(code);
  const ok = r && r.found && r.valid;
  return (
    <main className="bg-ccr-cream">
      <section className="relative overflow-hidden bg-ccr-ink px-5 pb-24 pt-16 text-ccr-cream md:pt-24">
        <Image src="/images/galerie/photo-19.jpg" alt="" fill priority sizes="100vw" className="object-cover opacity-25" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-ccr-ink/40 via-ccr-ink/70 to-ccr-ink" />
        <div className="relative mx-auto max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-ccr-gold">Vérification de certificat</p>
          <h1 className="mt-3 font-mono text-3xl font-black tracking-wider md:text-4xl">{code}</h1>
        </div>
      </section>
      <div className="relative z-10 mx-auto -mt-14 max-w-2xl px-5 pb-20">
        <div className="overflow-hidden rounded-3xl bg-white shadow-[0_20px_50px_-30px_rgba(32,28,22,0.45)]">
          <div className={`flex items-center gap-4 px-6 py-5 text-white md:px-8 ${ok ? "bg-gradient-to-r from-ccr-sky to-ccr-blue" : r === null ? "bg-ccr-ink" : "bg-gradient-to-r from-ccr-pink to-ccr-magenta"}`}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20 text-2xl font-black" aria-hidden="true">{ok ? "✓" : "!"}</span>
            <div>
              <p className="font-display text-2xl font-black">{ok ? "Certificat authentique" : r === null ? "Vérification impossible pour le moment" : r.found ? "Certificat annulé" : "Certificat introuvable"}</p>
              <p className="text-sm text-white/85">
                {ok ? (r.source === "gcd" ? "Délivré par la JCCR, jeunesse de CCR Casablanca." : "Délivré par la communauté CCR Casablanca.") : r === null ? "Réessayez dans quelques instants." : r.found ? "Ce certificat a été annulé par la communauté." : "Vérifiez le code : il figure sous le QR code du certificat."}
              </p>
            </div>
          </div>
          {r && r.found ? (
            <dl className="grid gap-4 px-6 py-6 sm:grid-cols-2 md:px-8">
              <div className="sm:col-span-2">
                <dt className="text-xs font-bold uppercase tracking-wide text-ccr-ink/45">Décerné à</dt>
                <dd className="font-display text-3xl font-black">{r.recipientName}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-ccr-ink/45">Événement</dt>
                <dd className="font-semibold">{r.eventName}</dd>
              </div>
              {r.eventDate ? (
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-ccr-ink/45">Date</dt>
                  <dd className="font-semibold">{day(r.eventDate)}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-ccr-ink/45">{r.source === "gcd" ? "Rôle" : "Mention"}</dt>
                <dd className="font-semibold">{r.mention ?? "Participation"}</dd>
              </div>
              {r.issuedAt ? (
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-ccr-ink/45">Délivré le</dt>
                  <dd className="font-semibold">{day(r.issuedAt)}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
        </div>
        <p className="mt-6 text-center text-sm">
          <Link href="/certificats" className="font-semibold text-ccr-magenta hover:underline">Vérifier un autre certificat</Link>
        </p>
        {r && r.found && r.source === "gcd" ? (
          <p className="mt-2 text-center text-xs text-ccr-ink/55">
            Vérification faite auprès de l&rsquo;interface officielle du Gospel Culture Day :{" "}
            <a href={`${GCD_VERIFY_URL}?code=${encodeURIComponent(code)}`} target="_blank" rel="noopener" className="font-semibold text-ccr-blue hover:underline">la voir</a>
          </p>
        ) : null}
      </div>
    </main>
  );
}
