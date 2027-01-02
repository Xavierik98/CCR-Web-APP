import Image from "next/image";

// Une teinte par département, sur la maquette de la Communication : sombre en
// haut, la couleur du département au milieu, claire en bas.
export type BadgeTone = { deep: string; mid: string; main: string; soft: string; pale: string; light: string; line: string; icons: [string, string] };

export type BadgeData = {
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  department: string;
  role: string | null;
  code: string;
  from: string;
  to: string;
  tone: BadgeTone;
  protocol: boolean;
  chip?: string;
  mapQr: string; // SVG
  checkinQr?: string; // SVG (protocole)
};

const GOLD = "#E3A638";
const MISSION = ["Rassembler", "Former", "et Envoyer"];

// Fond dessiné (et non « arrière-plan ») : il s'imprime toujours, avec des
// couleurs pleines, sans transparence, que les imprimantes rendent juste.
function Fill({ stops, across = false }: { stops: [string, number][]; across?: boolean }) {
  const flat = new Set(stops.map((s) => s[0])).size === 1;
  const id = `f${across ? "h" : "v"}${stops.map(([c, o]) => c.slice(1) + o).join("")}`;
  return (
    <svg aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
      {flat ? null : (
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2={across ? "1" : "0"} y2={across ? "0" : "1"}>
            {stops.map(([c, o]) => <stop key={o} offset={`${o}%`} stopColor={c} />)}
          </linearGradient>
        </defs>
      )}
      <rect width="100" height="100" fill={flat ? stops[0]![0] : `url(#${id})`} />
    </svg>
  );
}

const plain = (c: string): [string, number][] => [[c, 0]];

// Mélange opaque de deux couleurs (remplace les transparences).
function mix(a: string, b: string, t: number) {
  const n = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
}

function Photo({ b, border, back, color, className }: { b: BadgeData; border: string; back: string; color: string; className: string }) {
  const initials = `${b.firstName[0] ?? ""}${b.lastName[0] ?? ""}`.toUpperCase();
  return (
    <div className={`relative isolate shrink-0 overflow-hidden ${className}`} style={{ border: `3px solid ${border}` }}>
      <Fill stops={plain(back)} />
      {b.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={b.photoUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center font-display text-3xl font-black" style={{ color }}>{initials}</span>
      )}
    </div>
  );
}

// QR code sur blanc pur : indispensable pour qu'il se lise.
function Qr({ svg, size, pad }: { svg: string; size: number; pad: number }) {
  return (
    <div className="relative isolate shrink-0 overflow-hidden rounded-lg" style={{ padding: pad }}>
      <Fill stops={plain("#FFFFFF")} />
      {/* SVG généré côté serveur par la bibliothèque qrcode. */}
      <div style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
}

const SOCIALS = [
  ["Téléphone", "#E3A638", "M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"],
  ["WhatsApp", "#25D366", "M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"],
  ["Facebook", "#6F9BE6", "M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v7h4v-7h3l1-4h-4V8z"],
  ["Instagram", "#F0529A", "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5.5-1.5h.01"],
] as const;

const Stroke = ({ d, color, size }: { d: string; color: string; size: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

const corners = ["left-3 top-3 border-l border-t", "right-3 top-3 border-r border-t", "left-3 bottom-3 border-l border-b", "right-3 bottom-3 border-r border-b"].map((c) => (
  <span key={c} aria-hidden="true" className={`absolute z-10 h-5 w-5 ${c}`} style={{ borderColor: GOLD }} />
));

// La croix, portée en haut de la mission, entre deux filets.
function Cross({ tone, size }: { tone: BadgeTone; size: number }) {
  return (
    <div className="flex items-center justify-center gap-4" aria-hidden="true">
      <span className="relative isolate h-px w-16"><Fill stops={plain(tone.line)} /></span>
      <svg viewBox="0 0 20 28" width={(size * 20) / 28} height={size} fill={GOLD}><path d="M8 0h4v8h8v4h-8v16H8V12H0V8h8z" /></svg>
      <span className="relative isolate h-px w-16"><Fill stops={plain(tone.line)} /></span>
    </div>
  );
}

const card = "ccr-badge relative isolate overflow-hidden rounded-[18px] text-left text-white shadow-2xl";

function Header({ tone }: { tone: BadgeTone }) {
  return (
    <div className="flex flex-col items-center pt-6">
      <Image src="/logo-ccr-famille.png" alt="CCR Famille" width={46} height={82} className="h-[82px] w-auto" unoptimized />
      <p className="mt-2.5 text-[8.5px] font-bold uppercase tracking-[0.26em]" style={{ color: tone.light }}>Centre chrétien de restauration</p>
      <span className="relative isolate mt-3 h-px w-64"><Fill stops={plain(tone.line)} /></span>
    </div>
  );
}

// Recto, d'après la maquette de la Communication : photo cerclée, nom, poste,
// pictogrammes de l'équipe, code, et la salle sur la bande claire.
export function BadgeFront({ b }: { b: BadgeData }) {
  const t = b.tone;
  return (
    <div className={card}>
      <Fill stops={[[t.deep, 0], [t.mid, 40], [t.main, 64], [t.soft, 79], [t.pale, 88]]} />
      {corners}
      <Header tone={t} />
      <div className="mt-5 flex items-start gap-4 px-6">
        <div className="shrink-0">
          <Photo b={b} border={t.line} back={mix(t.mid, "#FFFFFF", 0.12)} color={t.light} className="h-[128px] w-[102px] rounded-[10px]" />
          <div className="mt-3 flex justify-center gap-2">
            {t.icons.map((d) => (
              <span key={d} className="relative isolate flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg">
                <Fill stops={plain(mix(t.mid, t.deep, 0.35))} />
                <Stroke d={d} color={t.light} size={15} />
              </span>
            ))}
          </div>
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <span className="relative isolate inline-block max-w-full overflow-hidden rounded-full px-2.5 py-1 text-[7.5px] font-bold uppercase leading-tight tracking-[0.16em]" style={{ border: `1px solid ${t.line}`, color: t.light }}>
            <Fill stops={plain(mix(t.mid, t.deep, 0.35))} />
            {b.chip ?? b.department}
          </span>
          <p className="mt-2.5 break-words font-display text-[19px] font-black uppercase leading-[1.08]">
            {b.firstName}
            <span className="block">{b.lastName}</span>
          </p>
          <p className="mt-2.5 text-[13px] font-bold leading-tight" style={{ color: "#FFE08A" }}>{b.role ?? "Membre"}</p>
          <p className="mt-0.5 text-[11px] font-semibold leading-snug">{b.department}</p>
        </div>
      </div>
      <div className="absolute inset-x-6 bottom-[106px] isolate overflow-hidden rounded-md py-1.5 text-center font-mono text-[11px] font-bold tracking-[0.26em]" style={{ color: "#F2C94D" }}>
        <Fill stops={plain(t.deep)} />
        {b.code}
      </div>
      <div className="absolute inset-x-0 bottom-0 isolate flex items-center gap-3 py-3.5 pl-10 pr-6" style={{ color: t.deep }}>
        <Fill stops={plain(t.pale)} />
        <Qr svg={b.mapQr} size={60} pad={5} />
        <div className="min-w-0">
          <p className="text-[9.5px] font-bold uppercase leading-snug tracking-[0.16em]">Localiser la salle de réunion</p>
          <p className="mt-0.5 text-[10px]">44 rue de Bazas, Gironde</p>
        </div>
      </div>
    </div>
  );
}

// Verso : la croix, la mission et les contacts ; pour le protocole, le QR code
// de présence personnel (chaque pointage lui est attribué).
export function BadgeBack({ b }: { b: BadgeData }) {
  const t = b.tone;
  const year = new Date().getFullYear();
  return (
    <div className={card}>
      <Fill stops={[[t.mid, 0], [t.deep, 72]]} />
      {corners}
      {/* Filigrane du logo derrière la mission. */}
      {b.protocol ? null : <Image src="/logo-ccr-famille.png" alt="" width={140} height={250} aria-hidden="true" unoptimized className="pointer-events-none absolute left-1/2 top-[158px] -z-10 h-[225px] w-auto -translate-x-1/2 opacity-[0.07]" />}
      <Header tone={t} />
      {b.protocol && b.checkinQr ? (
        <div className="flex flex-col items-center px-5 pt-3.5 text-center">
          <Cross tone={t} size={22} />
          <p className="mt-2 font-display text-[12.5px] font-black uppercase tracking-wide">Rassembler, Former et Envoyer</p>
          <div className="mt-3"><Qr svg={b.checkinQr} size={148} pad={10} /></div>
          <p className="mt-2.5 font-display text-[17px] font-black leading-tight">Je suis présent(e)</p>
          <p className="mt-1 text-[10px] font-semibold leading-snug" style={{ color: t.light }}>Scannez, retrouvez votre nom et confirmez.</p>
        </div>
      ) : (
        <div className="px-5 pt-6 text-center">
          <Cross tone={t} size={34} />
          <p className="mt-4 text-[9px] font-bold uppercase tracking-[0.38em]" style={{ color: t.light }}>Notre mission</p>
          <p className="mt-2.5 font-display text-[25px] font-black uppercase leading-[1.2] tracking-wide">
            {MISSION.map((w) => <span key={w} className="block">{w}</span>)}
          </p>
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 px-6 pb-[18px]">
        {b.protocol ? null : (
          <div className="mb-4 flex justify-center gap-3">
            {SOCIALS.map(([label, c, d]) => (
              <span key={label} title={label} className="relative isolate flex h-10 w-10 items-center justify-center overflow-hidden rounded-[10px]" style={{ border: `1px solid ${mix(t.deep, c, 0.45)}` }}>
                <Fill stops={plain(mix(t.deep, c, 0.12))} />
                <Stroke d={d} color={c} size={18} />
              </span>
            ))}
          </div>
        )}
        <p className="text-center text-[8px] font-semibold uppercase tracking-[0.18em]" style={{ color: t.light }}>CCR Famille · Casablanca, Maroc · {year}</p>
      </div>
    </div>
  );
}
