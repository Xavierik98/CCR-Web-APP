import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { GCD_VERIFY_URL, normalizeCode } from "./verify";

export const metadata: Metadata = {
  title: "Vérifier un certificat",
  description: "Vérifiez l'authenticité d'un certificat délivré par CCR Casablanca grâce à son code.",
};

async function check(formData: FormData) {
  "use server";
  const code = normalizeCode(String(formData.get("code") ?? ""));
  if (code) redirect(`/certificats/${encodeURIComponent(code)}`);
}

// Vérification des certificats : un bouton vers l'interface officielle de
// certification (Gospel Culture Day, JCCR). Les certificats d'autres
// événements créés dans l'intranet restent vérifiables par leur code.
export default function CertificatsPage() {
  return (
    <main className="bg-ccr-cream">
      <section className="relative overflow-hidden bg-ccr-ink px-5 pb-28 pt-16 text-ccr-cream md:pt-24">
        <Image src="/images/galerie/photo-19.jpg" alt="" fill sizes="100vw" className="object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-b from-ccr-ink/40 via-ccr-ink/70 to-ccr-ink" />
        <div className="relative mx-auto max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-ccr-gold-light">Gospel Culture Day 2026 · JCCR</p>
          <h1 className="mt-3 font-display text-4xl font-black md:text-5xl">Vérifier un certificat</h1>
          <p className="mt-3 text-ccr-cream/75">Vous avez reçu un certificat ? Il est authentique et vérifiable sur l&rsquo;interface officielle de certification : scannez le QR code du certificat, ou saisissez son numéro (il commence par GCD26).</p>
        </div>
      </section>
      <div className="mx-auto -mt-16 max-w-2xl px-5 pb-20">
        <div className="relative rounded-3xl border border-white/70 bg-white p-6 text-center shadow-[0_20px_50px_-30px_rgba(32,28,22,0.45)] md:p-10">
          <a
            href={GCD_VERIFY_URL}
            className="inline-flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-ccr-gold-light to-ccr-orange px-8 py-4 text-lg font-bold text-ccr-ink shadow-lg transition-transform hover:-translate-y-0.5 sm:w-auto"
          >
            Vérifier mon certificat
            <span aria-hidden="true">→</span>
          </a>
          <p className="mt-4 text-sm text-ccr-ink/55">Le numéro se trouve en bas du certificat, sous le QR code.</p>
          <details className="mt-8 border-t border-ccr-ink/5 pt-5 text-left">
            <summary className="cursor-pointer text-center text-xs font-semibold text-ccr-ink/50 hover:text-ccr-ink">Certificat d&rsquo;un autre événement de l&rsquo;église</summary>
            <form action={check} className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input name="code" required placeholder="Code du certificat" autoCapitalize="characters" className="min-w-0 flex-1 rounded-2xl border border-ccr-ink/10 bg-ccr-cream/60 px-4 py-3 font-mono uppercase tracking-wider outline-none focus:border-ccr-gold focus:bg-white" />
              <button type="submit" className="rounded-full bg-ccr-ink px-6 py-3 text-sm font-semibold text-ccr-cream hover:bg-ccr-ink/85">Vérifier</button>
            </form>
          </details>
        </div>
      </div>
    </main>
  );
}
