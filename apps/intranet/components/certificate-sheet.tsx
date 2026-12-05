import Image from "next/image";

export type CertificateData = { code: string; recipientName: string; eventName: string; eventDate: Date; mention: string | null; qrSvg: string; verify: string; revoked: boolean };

// Certificat au format A4 paysage, aux couleurs de CCR, avec QR code de vérification.
export function CertificateSheet({ c }: { c: CertificateData }) {
  const date = c.eventDate.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <div className="ccr-certificate relative mx-auto overflow-hidden bg-[#FFFDF8] text-ccr-ink shadow-2xl print:shadow-none">
      <div className="absolute inset-[14px] rounded-[6px] border-2 border-ccr-gold" />
      <div className="absolute inset-[22px] rounded-[4px] border border-ccr-gold/50" />
      <div className="absolute inset-x-[22px] top-[22px] h-2 bg-ccr-spectrum" />
      <span aria-hidden="true" className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-ccr-gold-light/20 blur-2xl" />
      <span aria-hidden="true" className="absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-ccr-sky/15 blur-2xl" />
      {c.revoked ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <span className="-rotate-12 rounded-xl border-4 border-ccr-magenta px-8 py-3 font-display text-5xl font-black uppercase text-ccr-magenta/80">Annulé</span>
        </div>
      ) : null}
      <div className="relative flex h-full flex-col items-center px-24 pb-14 pt-14 text-center">
        <Image src="/logo-ccr-famille.png" alt="CCR Famille" width={62} height={110} className="h-[110px] w-auto" />
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.42em] text-ccr-gold-deep">Centre chrétien de restauration · Casablanca</p>
        <p className="mt-6 font-display text-[54px] font-black leading-none">Certificat</p>
        <p className="mt-2 text-sm font-semibold uppercase tracking-[0.3em] text-ccr-magenta">{c.mention ?? "Participation"}</p>
        <p className="mt-7 text-sm italic text-ccr-ink/60">décerné à</p>
        <p className="mt-1 font-display text-[48px] font-black leading-tight text-ccr-ink">{c.recipientName}</p>
        <span className="mt-2 block h-[3px] w-40 rounded-full bg-gradient-to-r from-ccr-gold-light to-ccr-orange" />
        <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ccr-ink/75">
          pour sa participation à <strong className="text-ccr-ink">{c.eventName}</strong>, le {date}, organisé par l&rsquo;église CCR Casablanca.
        </p>
        <div className="mt-auto flex w-full items-end justify-between">
          <div className="w-56 text-left">
            <div className="h-px w-full bg-ccr-ink/40" />
            <p className="mt-1.5 text-xs font-semibold">Le Pasteur principal</p>
            <p className="text-[11px] text-ccr-ink/50">CCR Casablanca</p>
          </div>
          <div className="flex items-end gap-3 text-right">
            <div className="text-[11px] leading-snug text-ccr-ink/60">
              <p className="font-bold uppercase tracking-[0.18em] text-ccr-ink">Certificat vérifiable</p>
              <p>Code <span className="font-mono font-bold text-ccr-ink">{c.code}</span></p>
              <p>Vérifier sur {c.verify.replace(/^https?:\/\//, "").replace(/\/certificats\/.*/, "/certificats")}</p>
            </div>
            {/* SVG généré côté serveur par la bibliothèque qrcode. */}
            <div className="h-[92px] w-[92px] shrink-0 rounded-lg border border-ccr-ink/10 bg-white p-1.5" dangerouslySetInnerHTML={{ __html: c.qrSvg }} />
          </div>
        </div>
      </div>
    </div>
  );
}
