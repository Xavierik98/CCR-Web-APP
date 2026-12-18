"use client";

// Modèles d'annonces de la Communication : remplissent le titre et le texte
// (à compléter avant de programmer ou publier).
function lastSunday() {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

const TEMPLATES = [
  {
    key: "zoom",
    label: "Rassemblement en ligne (lien Zoom)",
    title: "Rassemblement dominical en ligne",
    body: (link?: string | null) => `*CULTE DOMINICAL*\n\nShalom famille,\n\nCi-joint le lien de notre rassemblement : ${link || "[collez ici le lien Zoom]"}\n\nBon moment à tous.\n\n_Communication CCR Casablanca_`,
  },
  {
    key: "audio",
    label: "Audio de la prédication (MP3)",
    title: "Audio de la prédication",
    body: () => `Shalom Famille,\n\nVous trouverez ci-joint l'audio de la prédication du ${lastSunday()} avec [nom du prédicateur].\n\nSemaine bénie à tous au nom de Jésus !\n\n_Communication CCR Casablanca_`,
  },
  {
    key: "photos",
    label: "Photos du rassemblement",
    title: "Photos du rassemblement",
    body: () => `Shalom Famille,\n\nRetrouvez quelques photos de notre rassemblement du ${lastSunday()}.\n\nMerci à tous pour ce beau moment !\n\n_Communication CCR Casablanca_`,
  },
];

export function TemplatePicker({ initial, meetingUrl }: { initial?: string; meetingUrl?: string | null }) {
  function apply(key: string) {
    const t = TEMPLATES.find((x) => x.key === key);
    if (!t) return;
    const form = document.getElementById("annonce-form") as HTMLFormElement | null;
    const title = form?.elements.namedItem("title") as HTMLInputElement | null;
    const body = form?.elements.namedItem("body") as HTMLTextAreaElement | null;
    if (title) title.value = t.title;
    if (body) {
      body.value = t.body(meetingUrl);
      body.focus();
      const at = body.value.indexOf("[");
      if (at >= 0) body.setSelectionRange(at, body.value.indexOf("]", at) + 1);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold">Partir d&rsquo;un modèle :</span>
      {TEMPLATES.map((t) => (
        <button
          key={t.key}
          type="button"
          ref={(el) => {
            if (el && initial === t.key && !el.dataset.done) {
              el.dataset.done = "1";
              setTimeout(() => apply(t.key), 0);
            }
          }}
          onClick={() => apply(t.key)}
          className="rounded-full border border-ccr-ink/15 bg-white px-3 py-1.5 text-xs font-semibold hover:border-ccr-gold hover:bg-ccr-gold/10"
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
