import type { Metadata } from "next";
import { redirect } from "next/navigation";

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
            <input name="code" required placeholder="Ex. GCD26-K7Q4M" autoCapitalize="characters" className="mt-2 w-full rounded-2xl border border-ccr-ink/10 bg-ccr-cream/60 px-4 py-4 font-mono text-lg uppercase tracking-wider outline-none focus:border-ccr-gold focus:bg-white focus:ring-2 focus:ring-ccr-gold/30" />
          </label>
          <button type="submit" className="mt-4 w-full rounded-full bg-ccr-gold px-6 py-3.5 font-semibold text-ccr-ink transition-colors hover:bg-ccr-gold-light">Vérifier</button>
        </form>
      </div>
    </main>
  );
}
