import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { GCD_VERIFY_URL } from "./verify";

export const metadata: Metadata = {
  title: "Vérifier un certificat",
  description: "Vérifiez l'authenticité d'un certificat délivré par CCR Casablanca grâce à son code.",
};

async function check(formData: FormData) {
  "use server";
  const code = String(formData.get("code") ?? "").trim().toUpperCase().replace(/\s+/g, "");
  if (code) redirect(`/certificats/${encodeURIComponent(code)}`);
}

// Saisie du code imprimé sous le QR code du certificat.
export default function CertificatsPage() {
  return (
    <main className="bg-ccr-cream">
      <section className="bg-ccr-ink px-5 pb-24 pt-16 text-ccr-cream md:pt-24">
        <div className="mx-auto max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-ccr-gold">Certificats</p>
          <h1 className="mt-3 font-display text-4xl font-black md:text-5xl">Vérifier un certificat</h1>
          <p className="mt-3 text-ccr-cream/70">Chaque certificat délivré par CCR Casablanca porte un code et un QR code. Scannez le QR code, ou saisissez le code ci-dessous.</p>
        </div>
      </section>
      <div className="mx-auto -mt-14 max-w-2xl px-5 pb-20">
        <form action={check} className="rounded-3xl border border-white/70 bg-white p-6 shadow-[0_20px_50px_-30px_rgba(32,28,22,0.45)] md:p-8">
          <label className="block">
            <span className="text-sm font-semibold">Code du certificat</span>
            <input name="code" required placeholder="Ex. GCD26-K7Q4-M2XP" autoCapitalize="characters" className="mt-2 w-full rounded-2xl border border-ccr-ink/10 bg-ccr-cream/60 px-4 py-4 font-mono text-lg uppercase tracking-wider outline-none focus:border-ccr-gold focus:bg-white focus:ring-2 focus:ring-ccr-gold/30" />
          </label>
          <button type="submit" className="mt-4 w-full rounded-full bg-ccr-gold px-6 py-3.5 font-semibold text-ccr-ink transition-colors hover:bg-ccr-gold-light">Vérifier</button>
          <p className="mt-3 text-center text-xs text-ccr-ink/50">Le numéro se trouve en bas du certificat, sous le QR code.</p>
        </form>

        <section className="mt-8 overflow-hidden rounded-3xl bg-ccr-ink text-ccr-cream shadow-[0_20px_50px_-30px_rgba(32,28,22,0.6)]">
          <div className="relative h-44 sm:h-56">
            <Image src="/images/galerie/photo-19.jpg" alt="Gospel Culture Day : remise du trophée" fill sizes="(min-width: 672px) 672px, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-ccr-ink via-ccr-ink/40 to-transparent" />
            <span className="absolute inset-x-0 top-0 h-1.5 bg-ccr-spectrum" />
            <p className="absolute bottom-4 left-6 text-xs font-bold uppercase tracking-[0.3em] text-ccr-gold-light">12 septembre 2026 · JCCR</p>
          </div>
          <div className="p-6 md:p-8">
            <h2 className="font-display text-2xl font-black md:text-3xl">Gospel Culture Day 2026</h2>
            <p className="mt-2 text-sm leading-relaxed text-ccr-cream/75">
              Vous avez participé au Gospel Culture Day et reçu un certificat ? Il est authentique et vérifiable. Saisissez ci-dessus le numéro qui commence par <span className="font-mono font-semibold text-ccr-gold-light">GCD26</span>, ou scannez le QR code imprimé sur votre certificat.
            </p>
            <ol className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
              {["Repérez le numéro sous le QR code", "Saisissez-le ou scannez le QR code", "Votre nom et votre rôle s'affichent"].map((t, i) => (
                <li key={t} className="flex items-start gap-3 rounded-2xl bg-white/5 p-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ccr-gold-light to-ccr-orange text-xs font-black text-ccr-ink">{i + 1}</span>
                  <span className="text-ccr-cream/85">{t}</span>
                </li>
              ))}
            </ol>
            <a href={GCD_VERIFY_URL} target="_blank" rel="noopener" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ccr-sky hover:underline">
              Interface officielle de vérification du Gospel Culture Day <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
