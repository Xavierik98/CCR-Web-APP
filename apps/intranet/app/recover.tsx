"use client";

import { useEffect, useState } from "react";

// Après une mise en ligne, un onglet resté ouvert peut réclamer d'anciens
// fichiers de la page : on recharge alors une fois, tout seul. Pour toute
// autre erreur, un écran propre propose de recharger au lieu d'une page blanche.
const isStale = (e: Error) => /ChunkLoadError|Loading chunk|Loading CSS chunk|dynamically imported module|Failed to fetch/i.test(`${e.name} ${e.message}`);

export function Recover({ error, reset, full = false }: { error: Error & { digest?: string }; reset: () => void; full?: boolean }) {
  const [reloading, setReloading] = useState(false);
  useEffect(() => {
    let last = 0;
    try { last = Number(sessionStorage.getItem("ccr-reload") ?? 0); } catch {}
    if (isStale(error) && Date.now() - last > 30000) {
      try { sessionStorage.setItem("ccr-reload", String(Date.now())); } catch {}
      setReloading(true);
      window.location.reload();
    }
  }, [error]);
  const box = (
    <div style={{ minHeight: full ? "100vh" : "60vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, background: "#FAF9F6", fontFamily: "system-ui, sans-serif", color: "#201C16" }}>
      <div style={{ maxWidth: 420, textAlign: "center" }}>
        <div style={{ height: 6, borderRadius: 6, background: "linear-gradient(90deg,#4FB9ED,#4174B6,#DA2979,#F2C94D,#EF8F34)", marginBottom: 24 }} />
        <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>{reloading ? "Mise à jour…" : "Un instant"}</h1>
        <p style={{ marginTop: 10, color: "#201C16AA", lineHeight: 1.5 }}>
          {reloading ? "Une nouvelle version vient d'être mise en ligne, la page se recharge." : "La page n'a pas pu s'afficher correctement. Rechargez-la : cela suffit presque toujours."}
        </p>
        {reloading ? null : (
          <div style={{ marginTop: 20, display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <button onClick={() => window.location.reload()} style={{ border: 0, borderRadius: 999, padding: "12px 22px", background: "#E3A638", color: "#201C16", fontWeight: 700, cursor: "pointer" }}>Recharger la page</button>
            <button onClick={() => reset()} style={{ border: "1px solid #201C1633", borderRadius: 999, padding: "12px 22px", background: "white", color: "#201C16", fontWeight: 600, cursor: "pointer" }}>Réessayer</button>
          </div>
        )}
      </div>
    </div>
  );
  return full ? (
    <html lang="fr">
      <body style={{ margin: 0 }}>{box}</body>
    </html>
  ) : box;
}
