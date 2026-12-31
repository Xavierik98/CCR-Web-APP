"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "./icons";

type LiveItem = { id: string; title: string; body: string; href: string; at: string; kind: string; discret?: boolean };
type Habitudes = { adapter: boolean; heures: string | null; discretes: string[] };

// --- Petit magasin partagé entre le moteur (une seule instance dans la mise
// en page) et les cloches (en-tête mobile et barre du haut).
type State = { items: LiveItem[]; unread: number; sound: boolean; permission: NotificationPermission | "unsupported"; panel: boolean; push: boolean; habitudes: Habitudes | null };
let state: State = { items: [], unread: 0, sound: true, permission: "default", panel: false, push: false, habitudes: null };
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
const useLive = () => useSyncExternalStore(subscribe, () => state, () => state);

const SEEN_KEY = "ccr-notif-vus";
const SOUND_KEY = "ccr-notif-son";
const READ_KEY = "ccr-notif-lu";
const store = {
  get(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {}
  },
};

// --- Ce que la sonnerie apprend de la personne (voir lib/habits.ts).
const HOUR_KEY = "ccr-notif-heure";
const teach = (body: Record<string, unknown>) =>
  fetch("/api/notifications/habitudes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(() => null);
// Une fois par heure d'utilisation, au plus.
function noteHour() {
  const hour = new Date().toISOString().slice(0, 13);
  if (store.get(HOUR_KEY) === hour) return;
  store.set(HOUR_KEY, hour);
  void teach({ quoi: "actif" });
}
const opened = (i: LiveItem) => void teach({ quoi: "ouvert", sortes: [i.kind] });

// --- Sonnerie : deux notes douces, générées sans fichier audio. Le
// navigateur n'autorise le son qu'après un premier toucher ou clic.
// Sur iPhone, le son est coupé (« interrupted ») après un appel, la mise en
// veille ou le passage en arrière-plan : on le réveille à chaque toucher, et
// on recrée le lecteur s'il a été fermé.
let audio: AudioContext | null = null;
function unlockAudio() {
  try {
    if (!audio || audio.state === "closed") audio = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (audio.state !== "running") void audio.resume();
  } catch {}
}
function ring() {
  navigator.vibrate?.([180, 80, 180]);
  if (!audio) return;
  if (audio.state !== "running") void audio.resume();
  const t = audio.currentTime + 0.05;
  for (const [freq, start] of [[880, 0], [1318.5, 0.16], [1760, 0.32]] as const) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t + start);
    gain.gain.exponentialRampToValueAtTime(0.25, t + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + start + 0.5);
    osc.connect(gain).connect(audio.destination);
    osc.start(t + start);
    osc.stop(t + start + 0.55);
  }
}

async function systemNotify(item: LiveItem) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const options = { body: item.body, icon: "/icons/icon-192.png", badge: "/icons/badge-96.png", tag: item.id, silent: !!item.discret, data: { href: item.href, kind: item.kind } };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) return void (await reg.showNotification(item.title, options));
    new Notification(item.title, options);
  } catch {}
}

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
function vapidKey(base64: string) {
  const b = atob((base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

// Abonne cet appareil aux notifications push (alerte même intranet fermé,
// avec la sonnerie du téléphone).
async function ensurePush() {
  if (!VAPID || !("serviceWorker" in navigator) || !("PushManager" in window) || Notification.permission !== "granted") return false;
  try {
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidKey(VAPID) }));
    const res = await fetch("/api/push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...sub.toJSON(), device: navigator.userAgent.slice(0, 120) }),
    });
    set({ push: res.ok });
    return res.ok;
  } catch {
    return false;
  }
}

export async function enableSystemNotifications() {
  if (!("Notification" in window)) return set({ permission: "unsupported" });
  unlockAudio();
  const permission = await Notification.requestPermission();
  set({ permission });
  if (permission === "granted" && (await ensurePush())) void fetch("/api/push/test", { method: "POST" });
}

const POLL_MS = 15000;

// Moteur : interroge l'intranet toutes les 15 secondes, sonne et affiche
// chaque nouveauté (messages du site, fiches, demandes de soutien, états de
// besoin, tâches), puis rafraîchit les compteurs du menu.
export function LiveNotifications() {
  const router = useRouter();
  const live = useLive();
  const [toasts, setToasts] = useState<LiveItem[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    set({
      sound: store.get(SOUND_KEY) !== "off",
      permission: "Notification" in window ? Notification.permission : "unsupported",
    });
    if ("Notification" in window && Notification.permission === "granted") void ensurePush();
    // Chaque toucher réveille le son (et pas seulement le premier).
    const unlock = () => {
      unlockAudio();
      noteHour();
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);

    let stopped = false;
    // Session en veille (15 min sans activité) : on ne s'arrête plus pour de
    // bon, on réessaie plus lentement ; les alertes push prennent le relais.
    let idle = false;
    const check = async () => {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        idle = res.status === 401;
        if (idle) return;
        if (!res.ok) return;
        const { items, habitudes } = (await res.json()) as { items: LiveItem[]; habitudes: Habitudes };
        const raw = store.get(SEEN_KEY);
        const seen = new Set<string>(raw ? JSON.parse(raw) : []);
        // Première ouverture sur cet appareil : ce qui existe déjà ne sonne pas.
        const fresh = raw === null ? [] : items.filter((i) => !seen.has(i.id));
        store.set(SEEN_KEY, JSON.stringify([...new Set([...items.map((i) => i.id), ...seen])].slice(0, 300)));
        const lastRead = store.get(READ_KEY) ?? "";
        set({ items, habitudes, unread: items.filter((i) => i.at > lastRead).length });
        if (fresh.length) {
          if (state.sound && fresh.some((i) => !i.discret)) ring();
          // Avec le push, le serveur a déjà compté l'alerte.
          if (!state.push) void teach({ quoi: "recu", sortes: [...new Set(fresh.map((i) => i.kind))] });
          setToasts((t) => [...fresh.slice(0, 3), ...t].slice(0, 3));
          // Avec le push, le serveur envoie déjà l'alerte du téléphone.
          if (!state.push && document.visibilityState === "hidden") fresh.slice(0, 3).forEach((i) => void systemNotify(i));
          router.refresh();
        }
      } catch {}
    };
    const loop = async () => {
      await check();
      if (!stopped) timer.current = setTimeout(loop, idle ? 60000 : POLL_MS);
    };
    void loop();
    const onVisible = () => {
      if (document.visibilityState === "visible" && !stopped) {
        unlockAudio();
        clearTimeout(timer.current);
        void loop();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [router]);

  // Les bandeaux disparaissent seuls après 8 secondes.
  useEffect(() => {
    if (!toasts.length) return;
    const t = setTimeout(() => setToasts((l) => l.slice(0, -1)), 8000);
    return () => clearTimeout(t);
  }, [toasts]);

  // Le panneau de la cloche ouvert remplace les bandeaux.
  useEffect(() => {
    if (live.panel) setToasts([]);
  }, [live.panel]);

  if (!toasts.length || live.panel) return null;
  return (
    <div className="pointer-events-none fixed inset-x-3 top-[calc(env(safe-area-inset-top)+4.5rem)] z-[60] flex flex-col items-end gap-2 md:inset-x-auto md:right-6 md:top-6 print:hidden" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex w-full max-w-sm animate-[ccr-toast_.35s_ease-out] items-start gap-3 rounded-2xl border border-ccr-ink/5 bg-white/95 p-3.5 shadow-xl shadow-ccr-ink/10 backdrop-blur-xl"
        >
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ccr-gold to-ccr-gold-light text-ccr-ink">
            <Icon name="bell" className="h-4 w-4" />
          </span>
          <Link href={t.href} onClick={() => {
              opened(t);
              setToasts((l) => l.filter((x) => x.id !== t.id));
            }} className="min-w-0 flex-1">
            <span className="block text-sm font-bold">{t.title}</span>
            <span className="block truncate text-sm text-ccr-ink/65">{t.body}</span>
          </Link>
          <button type="button" aria-label="Fermer" onClick={() => setToasts((l) => l.filter((x) => x.id !== t.id))} className="-mr-1 -mt-1 rounded-full p-1.5 text-ccr-ink/65 hover:bg-ccr-ink/5 hover:text-ccr-ink">
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`;
}

// Cloche : nombre de nouveautés, liste, et réglages (son, notifications du
// téléphone ou de l'ordinateur).
export function NotificationBell({ dark = false, nav = false }: { dark?: boolean; nav?: boolean }) {
  const live = useLive();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  useEffect(() => set({ panel: open }), [open]);

  const toggle = () => {
    unlockAudio();
    if (!open) {
      store.set(READ_KEY, new Date().toISOString());
      set({ unread: 0 });
    }
    setOpen(!open);
  };
  const adapter = (on: boolean) => {
    if (live.habitudes) set({ habitudes: { ...live.habitudes, adapter: on } });
    void teach({ quoi: "reglage", adapter: on });
  };
  const oublier = () => {
    set({ habitudes: { adapter: true, heures: null, discretes: [] } });
    void teach({ quoi: "oublier" });
  };
  const toggleSound = () => {
    unlockAudio();
    store.set(SOUND_KEY, live.sound ? "off" : "on");
    set({ sound: !live.sound });
    if (!live.sound) ring();
  };

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={`Notifications${live.unread ? ` (${live.unread} nouvelles)` : ""}`}
        className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors ${nav ? "bg-[rgb(var(--nav)/0.08)] hover:bg-[rgb(var(--nav)/0.15)]" : dark ? "text-ccr-cream hover:bg-ccr-cream/10" : "glass-card text-ccr-ink hover:text-ccr-magenta"}`}
      >
        <Icon name="bell" className="h-5 w-5" />
        {live.unread ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ccr-magenta px-1 text-[11px] font-black text-white">
            {live.unread > 9 ? "9+" : live.unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+4.5rem)] z-[60] overflow-hidden rounded-3xl border border-ccr-ink/5 bg-[#fff] text-ccr-ink shadow-2xl shadow-ccr-ink/20 md:absolute md:inset-x-auto md:right-0 md:top-12 md:w-96">
          <div className="flex items-center justify-between border-b border-ccr-ink/5 px-4 py-3">
            <p className="font-display text-base font-bold">Notifications</p>
            <button type="button" onClick={toggleSound} className="flex items-center gap-2 text-xs font-semibold text-ccr-ink/65">
              Sonnerie
              <span className={`relative h-5 w-9 rounded-full transition-colors ${live.sound ? "bg-ccr-gold" : "bg-ccr-ink/20"}`}>
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${live.sound ? "left-[1.125rem]" : "left-0.5"}`} />
              </span>
            </button>
          </div>
          {live.permission === "granted" ? (
            <div className="flex items-center justify-between gap-3 bg-ccr-cream px-4 py-2.5 text-xs text-ccr-ink/65">
              <span>{live.push ? "Alertes du téléphone activées, même intranet fermé." : "Alertes du téléphone activées quand l'intranet est ouvert."}</span>
              {live.push ? (
                <button type="button" onClick={() => void fetch("/api/push/test", { method: "POST" })} className="shrink-0 font-semibold text-ccr-magenta hover:underline">
                  Tester
                </button>
              ) : null}
            </div>
          ) : live.permission === "default" ? (
            <button type="button" onClick={() => void enableSystemNotifications()} className="flex w-full items-center gap-3 bg-ccr-gold/10 px-4 py-3 text-left text-sm hover:bg-ccr-gold/15">
              <Icon name="bell" className="h-4 w-4 shrink-0 text-ccr-gold" />
              <span>
                <span className="block font-semibold">Recevoir aussi les alertes du téléphone</span>
                <span className="block text-xs text-ccr-ink/70">Avec la sonnerie du téléphone, même quand l&rsquo;intranet est fermé.</span>
              </span>
            </button>
          ) : live.permission === "denied" ? (
            <p className="bg-ccr-cream px-4 py-2.5 text-xs text-ccr-ink/70">Alertes du téléphone bloquées : autorisez les notifications de ce site dans les réglages du navigateur.</p>
          ) : null}
          {live.habitudes ? (
            <div className="border-b border-ccr-ink/5 px-4 py-3 text-xs text-ccr-ink/75">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="font-semibold text-ccr-ink">S&rsquo;adapter à mes habitudes</span>
                <input type="checkbox" checked={live.habitudes.adapter} onChange={(e) => adapter(e.target.checked)} className="h-5 w-5 accent-ccr-gold" />
              </label>
              {live.habitudes.adapter ? (
                <>
                  <p className="mt-1 leading-relaxed">
                    {live.habitudes.heures ? <>Sonne surtout {live.habitudes.heures}. En dehors, l&rsquo;alerte arrive sans bruit.</> : <>La sonnerie apprend à vous connaître : encore quelques jours. D&rsquo;ici là, tout sonne.</>}
                    {live.habitudes.discretes.length ? <> Sans bruit aussi, car vous ne les ouvrez pas : {live.habitudes.discretes.join(", ").toLowerCase()}.</> : null}
                  </p>
                  <p className="mt-1">
                    Tâches, demandes d&rsquo;équipe, annonces et sécurité sonnent toujours.{" "}
                    <button type="button" onClick={oublier} className="font-semibold text-ccr-magenta hover:underline">Tout oublier</button>
                  </p>
                </>
              ) : (
                <p className="mt-1">Toutes les alertes sonnent, à toute heure.</p>
              )}
            </div>
          ) : null}
          <ul className="max-h-[45vh] divide-y divide-ccr-ink/5 overflow-y-auto">
            {live.items.length ? (
              live.items.slice(0, 15).map((i) => (
                <li key={i.id}>
                  <Link href={i.href} onClick={() => {
                    opened(i);
                    setOpen(false);
                  }} className="block px-4 py-3 hover:bg-ccr-gold/5">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold">{i.title}</span>
                      <span className="shrink-0 text-[11px] text-ccr-ink/65">{ago(i.at)}</span>
                    </span>
                    <span className="block truncate text-sm text-ccr-ink/70">{i.body}</span>
                  </Link>
                </li>
              ))
            ) : (
              <li className="px-4 py-6 text-center text-sm text-ccr-ink/70">Rien de nouveau pour le moment.</li>
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
