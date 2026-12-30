import { LEADERS } from "./leaders";
import { ACCES_TRAM, ADRESSE, MAPS_DIRECTIONS_URL } from "./contact";
import { DEPARTEMENTS } from "./departements";
import { getNextActivities, lieu, PROGRAMME } from "./programme";

// Questions fréquentes de l'assistant du site. Chaque réponse est composée à
// partir des informations du site (programme, adresse, départements) : changer
// un horaire à un seul endroit suffit. Rien n'est inventé ; une question hors
// de cette liste est transmise sur WhatsApp.
export type Reponse = { texte: string; liens?: { href: string; label: string }[]; suite?: string[] };
type Question = { id: string; label: string; mots: string[]; reponse: () => Reponse };

const jour = (d: Date) => d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
const enfants = DEPARTEMENTS.find((d) => d.icone === "ecodim");
const pasteur = LEADERS.find((l) => l.titre === "Pasteur principal");

export const QUESTIONS: Question[] = [
  {
    id: "horaires",
    label: "Quels sont les horaires ?",
    mots: ["horaire", "heure", "quand", "programme", "rassemblement", "culte", "messe", "reunion", "semaine", "dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "priere", "intercession", "delivrance", "affermissement"],
    reponse: () => ({
      texte: `Voici notre semaine :\n${PROGRAMME.map((p) => `${p.jour}, ${p.horaire} : ${p.titre}`).join("\n")}`,
      liens: [{ href: "/cultes-et-programmes", label: "Voir le programme" }],
      suite: ["prochain", "adresse"],
    }),
  },
  {
    id: "prochain",
    label: "C'est quand, le prochain rendez-vous ?",
    mots: ["prochain", "prochaine", "bientot", "aujourdhui", "ce soir", "demain"],
    reponse: () => {
      const [{ item, date }] = getNextActivities(new Date(), 1);
      return { texte: `Le prochain rendez-vous : ${item.titre}, ${jour(date)}, ${item.horaire}.\nLieu : ${lieu(item)}.`, liens: [{ href: "/cultes-et-programmes", label: "Voir le programme" }], suite: ["adresse", "visite"] };
    },
  },
  {
    id: "adresse",
    label: "Où êtes-vous ?",
    mots: ["adresse", "ou etes", "etes ou", "c est ou", "ou exactement", "ou se", "ou est", "ou sont", "lieu", "situe", "trouver", "venir", "itineraire", "tram", "tramway", "station", "carte", "plan", "localisation", "quartier", "chemin"],
    reponse: () => ({ texte: `Nous sommes au ${ADRESSE}.\n${ACCES_TRAM}`, liens: [{ href: MAPS_DIRECTIONS_URL, label: "Ouvrir l'itinéraire" }], suite: ["horaires", "visite"] }),
  },
  {
    id: "visite",
    label: "C'est ma première visite",
    mots: ["premiere", "visite", "visiter", "nouveau", "nouvelle", "decouvrir", "assister", "participer", "bienvenue", "connaitre"],
    reponse: () => {
      const d = PROGRAMME.find((p) => p.jour === "Dimanche");
      return { texte: `Vous êtes les bienvenus ! ${d ? `Le plus simple est de venir au ${d.titre.toLowerCase()} : ${d.horaire}, au ${ADRESSE}.` : ""}\nVous pouvez aussi nous écrire pour préparer votre venue.`, liens: [{ href: "/contact", label: "Préparer ma visite" }, { href: MAPS_DIRECTIONS_URL, label: "Itinéraire" }], suite: ["enfants", "departement"] };
    },
  },
  {
    id: "don",
    label: "Comment faire un don ?",
    mots: ["don", "dons", "donner", "dime", "offrande", "virement", "rib", "banque", "argent", "soutenir", "engagement", "engager", "contribuer", "payer"],
    reponse: () => ({ texte: "Quatre façons, au choix : pendant les rassemblements, par virement, par un engagement mensuel ou ponctuel, ou en nature (denrées et produits de première nécessité).", liens: [{ href: "/faire-un-don", label: "Choisir ma façon de donner" }], suite: ["horaires", "aide"] }),
  },
  {
    id: "departement",
    label: "Comment servir dans une équipe ?",
    mots: ["departement", "servir", "rejoindre", "benevole", "equipe", "integrer", "ministere", "ouvrier"],
    reponse: () => ({ texte: `Nous avons ${DEPARTEMENTS.length} départements : ${DEPARTEMENTS.map((d) => d.nom).join(", ")}.\nTouchez « Rejoindre » sur celui qui vous plaît : la demande arrive chez son responsable. Ou dites-moi ce que vous aimez faire !`, liens: [{ href: "/departements", label: "Voir les départements" }], suite: ["visite", "enfants"] }),
  },
  {
    id: "aide",
    label: "J'ai besoin d'aide",
    mots: ["besoin", "aide", "aidez", "difficulte", "difficile", "nourriture", "manger", "faim", "alimentaire", "denree", "secours", "assistance"],
    reponse: () => ({ texte: "Vous avez bien fait de demander. L'équipe sociale peut vous aider avec des denrées et des produits de première nécessité, selon le stock. Trois petites questions, et elle vous recontacte en toute discrétion.", liens: [{ href: "/demande-de-soutien", label: "Faire ma demande" }], suite: ["priere"] }),
  },
  {
    id: "enfants",
    label: "Et pour les enfants ?",
    mots: ["enfant", "enfants", "bebe", "fils", "fille", "ecodim", "garderie", "petits"],
    reponse: () => ({ texte: `Ils ont leur place : c'est l'Écodim. ${enfants?.description ?? ""}`, liens: [{ href: "/departements", label: "Découvrir l'Écodim" }], suite: ["horaires", "visite"] }),
  },
  {
    id: "priere",
    label: "Demander une prière",
    mots: ["prier pour", "priez", "demande de priere", "sujet de priere", "parler", "pasteur", "conseil", "rendez vous avec"],
    reponse: () => ({ texte: `Vous pouvez nous confier un sujet de prière ou demander à parler à quelqu'un : choisissez « Demande de prière » dans le formulaire.${pasteur ? `\nNotre pasteur principal est le ${pasteur.nom}.` : ""}`, liens: [{ href: "/contact", label: "Écrire à l'équipe" }, { href: "/equipe", label: "Voir l'équipe" }], suite: ["horaires"] }),
  },
  {
    id: "membres",
    label: "Espace membres et certificats",
    mots: ["membre", "connexion", "connecter", "intranet", "compte", "mot de passe", "certificat", "attestation", "verifier"],
    reponse: () => ({ texte: "L'espace membres s'ouvre avec le bouton « Espace membres », en haut de la page. Pour vérifier un certificat, il suffit de saisir son code.", liens: [{ href: "/certificats", label: "Vérifier un certificat" }], suite: ["horaires"] }),
  },
  {
    id: "photos",
    label: "Photos et actualités",
    mots: ["photo", "photos", "galerie", "image", "actualite", "actualites", "evenement", "nouvelles", "banquet", "annonce"],
    reponse: () => ({ texte: "Nos derniers moments sont dans la galerie, et ce qui arrive bientôt dans les actualités.", liens: [{ href: "/galerie", label: "Galerie" }, { href: "/actualites", label: "Actualités" }], suite: ["prochain"] }),
  },
];

export const ACCUEIL = ["horaires", "adresse", "visite", "don", "departement", "aide"];

const propre = (s: string) => ` ${s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;

// Réponse à une question écrite librement ; null quand rien ne correspond.
export function repondre(question: string): Reponse | null {
  const t = propre(question);
  if (/^ (merci|merci beaucoup|ok merci|super merci) $/.test(t)) return { texte: "Avec joie ! Une autre question ?", suite: ACCUEIL.slice(0, 3) };
  let best: Question | null = null;
  let score = 0;
  for (const q of QUESTIONS) {
    // Un mot entier compte, son pluriel aussi ; une expression compte double.
    const s = q.mots.reduce((n, m) => n + (t.includes(` ${m} `) || t.includes(` ${m}s `) ? (m.includes(" ") ? 2 : 1) : 0), 0);
    if (s > score) [best, score] = [q, s];
  }
  // « J'aime chanter » : le département qui correspond à ce que l'on aime.
  if (/ (aime|aimerais|sais|joue|passionne|servir|rejoindre|equipe|departement) /.test(t)) {
    const d = DEPARTEMENTS.map((x) => ({ x, s: x.motsCles.filter((m) => t.includes(` ${m}`)).length })).sort((a, b) => b.s - a.s)[0];
    if (d.s > 0) return { texte: `Le département ${d.x.nom} devrait vous plaire. ${d.x.description}`, liens: [{ href: "/departements#toutes", label: `Rejoindre ${d.x.nom}` }], suite: ["departement", "horaires"] };
  }
  if (best) return best.reponse();
  if (/^ (bonjour|bonsoir|salut|coucou|hello|salam|shalom)( |$)/.test(t)) return { texte: "Bonjour et bienvenue ! Que souhaitez-vous savoir ?", suite: ACCUEIL };
  return null;
}
