import Image from "next/image";

export type BadgeData = {
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  department: string;
  role: string | null;
  code: string;
  from: string;
  to: string;
  accent: string;
  protocol: boolean;
  variant?: "navy";
  chip?: string;
  mapQr: string; // SVG
  checkinQr?: string; // SVG (protocole)
};

const corners = (color: string) => (
  <>
    {["left-3 top-3 border-l border-t", "right-3 top-3 border-r border-t", "left-3 bottom-3 border-l border-b", "right-3 bottom-3 border-r border-b"].map((c) => (
      <span key={c} aria-hidden="true" className={`absolute h-5 w-5 ${c}`} style={{ borderColor: `${color}66` }} />
    ))}
  </>
);

function Header({ accent }: { accent: string }) {
  return (
    <div className="flex flex-col items-center pt-7">
      <Image src="/logo-ccr-famille.png" alt="CCR Famille" width={46} height={82} className="h-[82px] w-auto drop-shadow" />
      <p className="mt-2 text-[8.5px] font-bold uppercase tracking-[0.32em]" style={{ color: accent }}>Centre chrétien de restauration</p>
      <p className="text-[7.5px] uppercase tracking-[0.4em] text-white/45">Casablanca</p>
    </div>
  );
}

// Recto : photo, nom, rôle, code, et QR code pour localiser la communauté.
export function BadgeFront({ b }: { b: BadgeData }) {
  if (b.variant === "navy") return <NavyFront b={b} />;
  const initials = `${b.firstName[0] ?? ""}${b.lastName[0] ?? ""}`.toUpperCase();
  return (
    <div className="ccr-badge relative overflow-hidden text-left rounded-[22px] text-white shadow-2xl" style={{ background: `radial-gradient(120% 70% at 50% 0%, ${b.from}55 0%, transparent 60%), linear-gradient(170deg, #1d1914 0%, #120f0c 100%)` }}>
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5" style={{ background: `linear-gradient(90deg, ${b.from}, ${b.to})` }} />
      {corners(b.accent)}
      <Header accent={b.accent} />
      <div className="mx-6 mt-4 h-px" style={{ background: `linear-gradient(90deg, transparent, ${b.accent}88, transparent)` }} />
      <div className="mt-5 flex items-start gap-4 px-6">
        <div className="h-[118px] w-[94px] shrink-0 overflow-hidden rounded-2xl border-2 bg-white/5" style={{ borderColor: b.from }}>
          {b.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.photoUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center font-display text-3xl font-black" style={{ color: b.accent }}>{initials}</span>
          )}
        </div>
        <div className="min-w-0 pt-1">
          <span className="inline-block max-w-full rounded-full px-2.5 py-1 text-[8px] font-bold uppercase leading-tight tracking-[0.16em] text-white" style={{ background: `linear-gradient(90deg, ${b.from}, ${b.to})` }}>
            {b.department}
          </span>
          <p className="mt-2.5 font-display text-[19px] font-black uppercase leading-[1.05]">{b.firstName}</p>
          <p className="font-display text-[19px] font-black uppercase leading-[1.05]">{b.lastName}</p>
          <p className="mt-2 text-[10px] leading-snug text-white/65">{b.role ?? "Membre"}</p>
          <p className="text-[10px] font-semibold leading-snug text-white">{b.department}</p>
        </div>
      </div>
      <div className="mx-6 mt-4 rounded-full border px-3 py-1 text-center font-mono text-[10px] font-bold tracking-[0.25em]" style={{ borderColor: `${b.accent}55`, color: b.accent }}>
        {b.code}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-white/[0.92] px-6 py-3.5 text-ccr-ink">
        {/* SVG généré côté serveur par la bibliothèque qrcode. */}
        <div className="h-[64px] w-[64px] shrink-0 rounded-md bg-white p-1" dangerouslySetInnerHTML={{ __html: b.mapQr }} />
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-[0.22em]">Localiser la salle de réunion</p>
          <p className="text-[9px] text-ccr-ink/60">44 rue de Bazas, Gironde</p>
          <p className="mt-1 h-0.5 w-10 rounded-full" style={{ background: `linear-gradient(90deg, ${b.from}, ${b.to})` }} />
        </div>
      </div>
    </div>
  );
}

// Verso : mission et contacts ; pour le protocole, QR code de présence
// personnel (chaque pointage lui est attribué).
export function BadgeBack({ b }: { b: BadgeData }) {
  if (b.variant === "navy") return <NavyBack b={b} />;
  return (
    <div className="ccr-badge relative overflow-hidden text-left rounded-[22px] text-white shadow-2xl" style={{ background: `radial-gradient(120% 60% at 50% 100%, ${b.to}55 0%, transparent 60%), linear-gradient(190deg, #1d1914 0%, #120f0c 100%)` }}>
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-ccr-spectrum" />
      {corners(b.accent)}
      <Header accent={b.accent} />
      {b.protocol && b.checkinQr ? (
        <div className="mt-4 flex flex-col items-center px-6 text-center">
          <p className="text-[9px] font-bold uppercase tracking-[0.3em]" style={{ color: b.accent }}>Protocole · Accueil</p>
          <div className="mt-3 rounded-2xl bg-white p-2.5 shadow-lg">
            <div className="h-[150px] w-[150px]" dangerouslySetInnerHTML={{ __html: b.checkinQr }} />
          </div>
          <p className="mt-3 font-display text-[17px] font-black leading-tight">Je suis présent(e)</p>
          <p className="mt-1 text-[10px] text-white/65">Scannez avec l&rsquo;appareil photo, retrouvez votre nom et confirmez.</p>
          <p className="mt-2 text-[9px] uppercase tracking-[0.2em] text-white/45">Accueil : {b.firstName} {b.lastName}</p>
        </div>
      ) : (
        <div className="mt-6 px-7 text-center">
          <p className="text-[9px] font-bold uppercase tracking-[0.34em]" style={{ color: b.accent }}>Notre mission</p>
          <div className="mx-auto mt-3 flex items-center justify-center gap-3">
            <span className="h-px w-14" style={{ background: `${b.accent}88` }} />
            <span className="text-sm" style={{ color: b.accent }}>✝</span>
            <span className="h-px w-14" style={{ background: `${b.accent}88` }} />
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-white/85">
            « <strong className="font-bold text-white">Former, équiper et conduire</strong> <em>les familles à une vie transformée par</em> <strong className="font-bold text-white">Jésus-Christ</strong>. »
          </p>
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 px-6 pb-5">
        {b.protocol ? null : (
          <div className="mb-4 flex justify-center gap-2.5">
            {[
              ["Téléphone", "M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z", "#F2C94D"],
              ["WhatsApp", "M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z", "#4FB9ED"],
              ["Facebook", "M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v7h4v-7h3l1-4h-4V8z", "#4174B6"],
              ["Instagram", "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5.5-1.5h.01", "#DA2979"],
            ].map(([label, d, c]) => (
              <span key={label} title={label} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke={c} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
              </span>
            ))}
          </div>
        )}
        <p className="border-t border-white/10 pt-3 text-center text-[8px] uppercase tracking-[0.28em] text-white/40">CCR Famille · Casablanca, Maroc · {new Date().getFullYear()}</p>
      </div>
    </div>
  );
}

// Badge de la Communication, d'après la maquette remise : bleu nuit qui
// s'éclaircit vers le bas, coins dorés, photo cerclée de bleu, bande claire
// avec le QR code de la communauté ; verso bleu nuit, mission et réseaux.
const NAVY = { deep: "#0B1A3C", mid: "#132B63", royal: "#2D5AA8", sky: "#8FB3E8", line: "#4F7FD0", gold: "#E3A638" };

function NavyHeader() {
  return (
    <div className="flex flex-col items-center pt-7">
      <Image src="/logo-ccr-famille.png" alt="CCR Famille" width={46} height={82} className="h-[82px] w-auto drop-shadow" />
      <p className="mt-3 text-[8.5px] font-bold uppercase tracking-[0.3em]" style={{ color: NAVY.sky }}>Centre chrétien de restauration</p>
    </div>
  );
}

const icon = (d: string, color: string) => (
  <svg viewBox="0 0 24 24" className="h-[15px] w-[15px]" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

function NavyFront({ b }: { b: BadgeData }) {
  const initials = `${b.firstName[0] ?? ""}${b.lastName[0] ?? ""}`.toUpperCase();
  return (
    <div
      className="ccr-badge relative overflow-hidden text-left rounded-[18px] text-white shadow-2xl"
      style={{ background: `linear-gradient(180deg, ${NAVY.deep} 0%, ${NAVY.mid} 34%, ${NAVY.royal} 56%, #A9BCDC 76%, #D3DAE6 86%, #D3DAE6 100%)` }}
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px]" style={{ background: `linear-gradient(90deg, transparent, ${NAVY.line}, transparent)` }} />
      {corners(NAVY.gold)}
      <NavyHeader />
      <div className="mx-8 mt-3 h-px" style={{ background: `linear-gradient(90deg, transparent, ${NAVY.sky}55, transparent)` }} />
      <div className="mt-5 flex items-start gap-4 px-6">
        <div className="shrink-0">
          <div className="h-[128px] w-[100px] overflow-hidden rounded-[10px] border-2 bg-white/10" style={{ borderColor: NAVY.line, boxShadow: `0 0 18px ${NAVY.line}66` }}>
            {b.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.photoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center font-display text-3xl font-black" style={{ color: NAVY.sky }}>{initials}</span>
            )}
          </div>
          <div className="mt-3 flex flex-col items-center gap-2">
            {[
              "M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zm8 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
              "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21",
            ].map((d) => (
              <span key={d} className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10">{icon(d, NAVY.sky)}</span>
            ))}
          </div>
        </div>
        <div className="min-w-0 pt-1">
          <span className="inline-block max-w-full rounded-full border px-2.5 py-[3px] text-[8px] font-bold uppercase leading-tight tracking-[0.18em]" style={{ borderColor: `${NAVY.line}AA`, background: `${NAVY.line}33`, color: NAVY.sky }}>
            {b.chip ?? b.department}
          </span>
          <p className="mt-3 font-display text-[18px] font-black uppercase leading-[1.08] [text-shadow:0_1px_6px_rgba(0,0,0,0.35)]">{b.firstName}</p>
          <p className="font-display text-[18px] font-black uppercase leading-[1.08] [text-shadow:0_1px_6px_rgba(0,0,0,0.35)]">{b.lastName}</p>
          <p className="mt-2.5 text-[10px] leading-snug text-white/70">{/^membre$/i.test(b.role ?? "Membre") ? "Membre de la" : b.role}</p>
          <p className="text-[10px] font-semibold leading-snug text-white">{b.department}</p>
        </div>
      </div>
      <div className="absolute inset-x-6 bottom-[108px] rounded-md border px-3 py-1 text-center font-mono text-[9.5px] font-bold tracking-[0.28em]" style={{ borderColor: `${NAVY.gold}88`, color: "#9A6A0C", background: "rgba(255,255,255,0.35)" }}>
        {b.code}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 px-6 py-4" style={{ background: "rgba(196,204,218,0.92)" }}>
        {/* SVG généré côté serveur par la bibliothèque qrcode. */}
        <div className="h-[70px] w-[70px] shrink-0 rounded-md bg-white p-1.5 shadow" dangerouslySetInnerHTML={{ __html: b.mapQr }} />
        <div className="min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-[0.24em]" style={{ color: NAVY.mid }}>Localiser la salle de réunion</p>
          <p className="text-[9px]" style={{ color: `${NAVY.mid}AA` }}>Scanner pour localiser la salle de réunion</p>
          <p className="text-[9px]" style={{ color: `${NAVY.mid}AA` }}>44 rue de Bazas, Gironde</p>
        </div>
      </div>
    </div>
  );
}

function NavyBack({ b }: { b: BadgeData }) {
  return (
    <div className="ccr-badge relative overflow-hidden text-left rounded-[18px] text-white shadow-2xl" style={{ background: `linear-gradient(185deg, ${NAVY.mid} 0%, ${NAVY.deep} 70%)` }}>
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px]" style={{ background: `linear-gradient(90deg, transparent, ${NAVY.line}, transparent)` }} />
      {corners(NAVY.gold)}
      {/* Filigrane du logo derrière la mission. */}
      <Image src="/logo-ccr-famille.png" alt="" width={140} height={250} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[150px] h-[230px] w-auto -translate-x-1/2 opacity-[0.07]" />
      <NavyHeader />
      <div className="mx-8 mt-3 h-px" style={{ background: `linear-gradient(90deg, transparent, ${NAVY.sky}55, transparent)` }} />
      <div className="relative mt-8 px-7 text-center">
        <p className="text-[9px] font-bold uppercase tracking-[0.4em]" style={{ color: NAVY.sky }}>Notre mission</p>
        <div className="mx-auto mt-3 flex items-center justify-center gap-3">
          <span className="h-px w-16" style={{ background: `${NAVY.line}AA` }} />
          <span className="text-sm" style={{ color: NAVY.sky }}>✝</span>
          <span className="h-px w-16" style={{ background: `${NAVY.line}AA` }} />
        </div>
        <p className="mt-5 text-[13.5px] leading-relaxed text-white/80">
          « <strong className="font-bold text-white">Former, équiper et conduire</strong> <em>les familles à une vie transformée par</em> <strong className="font-bold text-white">Jésus-Christ.</strong> »
        </p>
      </div>
      <div className="absolute inset-x-0 bottom-0 px-6 pb-5">
        <div className="mb-4 flex justify-center gap-3">
          {[
            ["Téléphone", "M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z", "#E3A638"],
            ["WhatsApp", "M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z", "#25D366"],
            ["Facebook", "M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v7h4v-7h3l1-4h-4V8z", "#4F7FD0"],
            ["Instagram", "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5.5-1.5h.01", "#DA2979"],
          ].map(([label, d, c]) => (
            <span key={label} title={label} className="flex h-11 w-11 items-center justify-center rounded-[10px] border" style={{ borderColor: `${c}55`, background: `${c}1A` }}>
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke={c} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
            </span>
          ))}
        </div>
        <div className="flex justify-between border-t border-white/10 pt-3 text-[7.5px] uppercase tracking-[0.26em] text-white/40">
          <span>CCR Famille · {new Date().getFullYear()}</span>
          <span>Casablanca, Maroc</span>
        </div>
      </div>
    </div>
  );
}
