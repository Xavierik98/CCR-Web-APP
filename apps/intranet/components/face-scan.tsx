"use client";

// Animation de reconnaissance (Face ID, empreinte) aux couleurs du logo :
// cadre qui respire et visage tracé pendant l'analyse, anneau du spectre
// pendant la vérification, coche dessinée une fois reconnu.
export type ScanState = "scanning" | "processing" | "success" | "error";

export function FaceScan({ state, size = 132 }: { state: ScanState; size?: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" className={`ccr-face ccr-face-${state}`}>
      <defs>
        <linearGradient id="ccr-spec" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4FB9ED" />
          <stop offset="30%" stopColor="#4174B6" />
          <stop offset="55%" stopColor="#DA2979" />
          <stop offset="80%" stopColor="#F2C94D" />
          <stop offset="100%" stopColor="#EF8F34" />
        </linearGradient>
        <linearGradient id="ccr-scanline" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4FB9ED" stopOpacity="0" />
          <stop offset="50%" stopColor="#4FB9ED" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#4FB9ED" stopOpacity="0" />
        </linearGradient>
        <clipPath id="ccr-face-clip">
          <rect x="18" y="18" width="84" height="84" rx="20" />
        </clipPath>
      </defs>

      {/* Cadre aux quatre coins */}
      <g className="ccr-face-frame" fill="none" stroke="url(#ccr-spec)" strokeWidth="4.5" strokeLinecap="round">
        <path d="M14 36V26a12 12 0 0 1 12-12h10" />
        <path d="M84 14h10a12 12 0 0 1 12 12v10" />
        <path d="M106 84v10a12 12 0 0 1-12 12H84" />
        <path d="M36 106H26a12 12 0 0 1-12-12V84" />
      </g>

      {/* Visage tracé */}
      <g className="ccr-face-lines" fill="none" stroke="#FAF9F6" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path pathLength="1" d="M44 46v6" />
        <path pathLength="1" d="M76 46v6" />
        <path pathLength="1" d="M60 46v16h-4" />
        <path pathLength="1" d="M46 74c8 8 20 8 28 0" />
      </g>

      {/* Ligne de balayage */}
      <g clipPath="url(#ccr-face-clip)">
        <rect className="ccr-face-scanline" x="12" y="18" width="96" height="3" rx="1.5" fill="url(#ccr-scanline)" />
      </g>

      {/* Anneau de vérification */}
      <circle className="ccr-face-ring" cx="60" cy="60" r="44" fill="none" stroke="url(#ccr-spec)" strokeWidth="5" strokeLinecap="round" pathLength="1" />

      {/* Coche */}
      <circle className="ccr-face-disc" cx="60" cy="60" r="44" fill="none" stroke="#F2C94D" strokeWidth="5" pathLength="1" />
      <path className="ccr-face-check" pathLength="1" d="M40 61l14 14 27-29" fill="none" stroke="#F2C94D" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />

      {/* Croix d'échec */}
      <g className="ccr-face-cross" stroke="#DA2979" strokeWidth="7" strokeLinecap="round">
        <path pathLength="1" d="M45 45l30 30" />
        <path pathLength="1" d="M75 45L45 75" />
      </g>
    </svg>
  );
}
