import { ADRESSE } from "./contact";

// Section 1.D du cahier des charges. Horaires fournis par le client (25/11) ;
// éditables depuis l'intranet une fois le CMS câblé (section 6), sans toucher au code.
export const PROGRAMME = [
  {
    jour: "Lundi à vendredi",
    titre: "Prière du matin",
    image: "/images/programme/priere-de-minuit.jpg",
    horaire: "06h00 - 06h30",
    description: "30 minutes de prière chaque matin.",
    icon: "clock",
    accent: "gold",
  },
  {
    jour: "Lundi",
    titre: "Cours d'affermissement",
    image: "/images/about/photo-3.jpg",
    horaire: "20h30 - 21h30",
    icon: "book",
    accent: "blue",
  },
  {
    jour: "Mardi",
    titre: "Intercession",
    image: "/images/programme/intercession.jpg",
    horaire: "19h30 - 21h30",
    icon: "spark",
    accent: "magenta",
  },
  {
    jour: "Mercredi",
    titre: "Rassemblement de maison",
    image: "/images/galerie/photo-1.jpg",
    horaire: "19h30 - 21h00",
    description:
      "Rassemblement dans vos quartiers respectifs, dans une maison choisie au préalable, en communion fraternelle autour de la Parole de Dieu.",
    icon: "home",
    accent: "gold",
    span: true,
  },
  {
    jour: "Vendredi",
    titre: "Rassemblement de délivrance",
    image: "/images/hero-1.jpg",
    horaire: "19h30 - 21h30",
    icon: "bolt",
    accent: "magenta",
  },
  {
    jour: "Samedi",
    titre: "Prière de la jeunesse",
    image: "/images/galerie/photo-3.jpg",
    horaire: "21h00 - 21h30",
    description: "30 minutes de prière.",
    icon: "star",
    accent: "blue",
  },
  {
    jour: "Dimanche",
    titre: "Rassemblement dominical",
    image: "/images/about/photo-2.jpg",
    horaire: "10h30 - 13h30",
    icon: "users",
    accent: "gold",
    featured: true,
  },
] as const;

export type ProgrammeItem = (typeof PROGRAMME)[number];

export const ACCENTS = {
  gold: { text: "text-ccr-gold-light", bg: "bg-ccr-gold/10" },
  magenta: { text: "text-ccr-pink", bg: "bg-ccr-magenta/10" },
  blue: { text: "text-ccr-sky", bg: "bg-ccr-blue/10" },
};

// Le rassemblement de maison a lieu dans les quartiers, pas dans la salle.
export function lieu(item: ProgrammeItem) {
  return item.titre === "Rassemblement de maison" ? "Dans les maisons, par quartier" : "Salle de réunion CCR Casablanca";
}

// Les prochains rendez-vous de la semaine, du plus proche au plus lointain.
export function getNextActivities(from: Date, count: number) {
  return PROGRAMME.map((item) => ({ item, date: getNextOccurrence(item, from) }))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, count);
}

// Lien « ajouter à mon agenda » (Google Agenda), à l'heure de Casablanca.
export function agendaLink(item: ProgrammeItem, date: Date) {
  const jour = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  const [debut, fin] = item.horaire.split(" - ").map((h) => `${jour}T${h.replace("h", "")}00`);
  const q = new URLSearchParams({ action: "TEMPLATE", text: `${item.titre}, CCR Famille`, dates: `${debut}/${fin}`, ctz: "Africa/Casablanca", location: lieu(item) === "Salle de réunion CCR Casablanca" ? ADRESSE : lieu(item) });
  return `https://calendar.google.com/calendar/render?${q}`;
}

// Jours de la semaine au sens de Date.getDay() (0 = dimanche).
const JOURS: Record<string, number[]> = {
  Dimanche: [0],
  Lundi: [1],
  Mardi: [2],
  Mercredi: [3],
  Jeudi: [4],
  Vendredi: [5],
  Samedi: [6],
  "Lundi à vendredi": [1, 2, 3, 4, 5],
};

// Calcule la prochaine occurrence (date + heure) d'un élément du programme
// hebdomadaire à partir d'une date de référence, pour que "Prochaines
// activités" bascule automatiquement sans intervention manuelle. Une
// modification ponctuelle par un administrateur (via le futur CMS) restera
// prioritaire une fois ce module câblé.
export function getNextOccurrence(item: ProgrammeItem, from: Date): Date {
  const [heureDebut] = item.horaire.split(" - ");
  const [heures, minutes] = heureDebut.split("h").map(Number);
  const jours = JOURS[item.jour] ?? [];

  let meilleure: Date | null = null;
  for (const jour of jours) {
    const candidate = new Date(from);
    const decalage = (jour - from.getDay() + 7) % 7;
    candidate.setDate(from.getDate() + decalage);
    candidate.setHours(heures, minutes, 0, 0);
    if (candidate <= from) {
      candidate.setDate(candidate.getDate() + 7);
    }
    if (!meilleure || candidate < meilleure) {
      meilleure = candidate;
    }
  }

  return meilleure ?? from;
}
