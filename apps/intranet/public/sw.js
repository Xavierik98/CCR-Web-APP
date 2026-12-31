// Service worker de l'application CCR Famille (PWA).
// - Notifications push : affichées même application fermée, avec le son du
//   téléphone ; un toucher ouvre la bonne page.
// - Hors connexion : page d'attente aux couleurs CCR.
// - Cache : uniquement les fichiers publics (scripts, styles, polices,
//   icônes). Les pages et les données des membres ne sont jamais gardées sur
//   l'appareil.
const VERSION = "ccr-v4";
const STATIC = `${VERSION}-static`;
const OFFLINE = "/hors-ligne.html";
const PRECACHE = [OFFLINE, "/icons/icon-192.png", "/icons/badge-96.png", "/logo-ccr-famille.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC)
      .then((c) => c.addAll(PRECACHE))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.registration.navigationPreload?.enable().catch(() => {}))
      .then(() => self.clients.claim()),
  );
});

const isStatic = (url) =>
  url.origin === self.location.origin &&
  (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname === "/logo-ccr-famille.png" || url.pathname === "/icon.png");

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Pages : toujours le réseau (données à jour, session vérifiée) ; la page
  // hors connexion seulement si le réseau ne répond pas.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const preload = await event.preloadResponse;
          if (preload) return preload;
          return await fetch(req);
        } catch {
          return (await caches.match(OFFLINE)) || new Response("Hors connexion", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
        }
      })(),
    );
    return;
  }

  // Fichiers publics versionnés : cache d'abord (chargement instantané).
  if (isStatic(url)) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
  }
});

// Notification push envoyée par le serveur (même application fermée).
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "CCR Famille", body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "CCR Famille", {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      // Chaque alerte a son identifiant : le téléphone sonne à chaque fois.
      tag: data.tag || `ccr-${Date.now()}`,
      renotify: true,
      // Alerte discrète : affichée sans son ni vibration (voir lib/habits.ts).
      ...(data.silent ? { silent: true } : { silent: false, vibrate: [180, 80, 180] }),
      timestamp: Date.now(),
      data: { href: data.href || "/tableau-de-bord", kind: data.kind },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.href || "/tableau-de-bord", self.location.origin).href;
  // La sonnerie apprend que ce genre d'alerte intéresse la personne.
  const kind = event.notification.data?.kind;
  if (kind) {
    event.waitUntil(
      self.registration.pushManager
        .getSubscription()
        .then((s) => s && fetch("/api/push/ouvert", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: s.endpoint, sorte: kind }) }))
        .catch(() => {}),
    );
  }
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.startsWith(self.location.origin) && "focus" in c) {
          c.navigate(url);
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});

// Abonnement push renouvelé par le navigateur : on le réenregistre.
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    self.registration.pushManager
      .subscribe(event.oldSubscription?.options || { userVisibleOnly: true })
      .then((sub) =>
        fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...sub.toJSON(), device: "renouvellement" }) }),
      )
      .catch(() => {}),
  );
});
