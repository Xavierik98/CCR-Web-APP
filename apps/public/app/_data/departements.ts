// Liste mise à jour le 25/11 : Coiffure, Couture et stylisme et Patisserie
// retirés. Finance + Trésorerie fusionnés en "Finances". Communication +
// Média + Infographie + Informatique fusionnés en "Communication et Média".
// Ajout de "Service d'ordre" (accueil, protocole) le 26/11. Ajout le 03/12 de
// l'Intercession, de la Jeunesse (JCCR) et de l'Écodim : la liste reprend les
// huit départements de l'intranet. Couleurs : celles du logo.
import type { DepartementIcon } from "../departements/_components/department-icon";

export type Departement = {
  nom: string;
  description: string;
  categorie: "Ministère" | "Formation et métier";
  icone: DepartementIcon;
  couleur: "gold" | "blue" | "magenta" | "sky" | "orange" | "night" | "sunny" | "spectrum";
  // Vitrine animée : photo, grand mot posé sur la photo, et mots qui
  // orientent un visiteur vers ce département quand il décrit ce qu'il aime.
  photo: string;
  accroche: string;
  profil: string;
  motsCles: string[];
};

export const DEPARTEMENTS: Departement[] = [
  {
    nom: "Louange",
    icone: "louange",
    couleur: "gold",
    description: "Conduite de la louange et de l'adoration pendant les cultes.",
    categorie: "Ministère",
    photo: "/images/about/photo-2.jpg",
    accroche: "Chantez",
    profil: "chanteurs, musiciens et cœurs d'adorateurs",
    motsCles: ["chant", "chante", "chanter", "musique", "musicien", "instrument", "piano", "guitare", "batterie", "basse", "clavier", "voix", "choriste", "adoration", "louange", "orchestre"],
  },
  {
    nom: "Communication et Média",
    icone: "communication",
    couleur: "blue",
    description:
      "Annonces, réseaux sociaux, conception graphique, son et image des cultes, informatique : tout ce qui fait rayonner et fonctionner techniquement l'église.",
    categorie: "Ministère",
    photo: "/images/galerie/photo-22.jpg",
    accroche: "Créez",
    profil: "vidéastes, photographes, graphistes, techniciens du son et de l'informatique",
    motsCles: ["video", "photo", "camera", "montage", "reseau", "instagram", "facebook", "graphis", "design", "affiche", "son", "sono", "technique", "informatique", "ordinateur", "internet", "media", "communication", "image", "live", "projection"],
  },
  {
    nom: "Finances",
    icone: "finances",
    couleur: "sky",
    description:
      "Gestion financière et suivi budgétaire de l'église, collecte et suivi des offrandes et engagements.",
    categorie: "Ministère",
    photo: "/images/galerie/photo-5.jpg",
    accroche: "Gérez",
    profil: "personnes rigoureuses, à l'aise avec les chiffres et la gestion",
    motsCles: ["argent", "compta", "gestion", "gerer", "chiffre", "budget", "finance", "tresor", "offrande", "banque", "calcul", "excel"],
  },
  {
    nom: "Intercession",
    icone: "intercession",
    couleur: "night",
    description: "Prière pour l'église, ses membres et la ville : veilles, chaînes de prière et soutien spirituel des cultes.",
    categorie: "Ministère",
    photo: "/images/galerie/photo-13.jpg",
    accroche: "Priez",
    profil: "personnes qui ont à cœur de prier pour l'église et la ville",
    motsCles: ["prier", "priere", "intercession", "interceder", "veille", "jeune", "jeuner", "spirituel"],
  },
  {
    nom: "Jeunesse (JCCR)",
    icone: "jeunesse",
    couleur: "sunny",
    description: "Les jeunes de CCR : louange, formation, service et vraies amitiés, pour porter l'église d'aujourd'hui et de demain.",
    categorie: "Ministère",
    photo: "/images/galerie/photo-24.jpg",
    accroche: "Osez",
    profil: "jeunes et étudiants prêts à servir, apprendre et s'entraider",
    motsCles: ["jeune", "jeunesse", "ado", "adolescent", "etudiant", "etude", "universit", "jccr", "amis", "sport"],
  },
  {
    nom: "Écodim",
    icone: "ecodim",
    couleur: "spectrum",
    description: "L'école du dimanche : les enfants découvrent la Bible pendant le culte, avec des moniteurs formés.",
    categorie: "Ministère",
    photo: "/images/galerie/photo-14.jpg",
    accroche: "Semez",
    profil: "moniteurs patients qui aiment raconter la Bible aux enfants",
    motsCles: ["enfant", "gamin", "petit", "enseign", "ecole", "moniteur", "bible", "histoire", "eduqu", "animation", "dessin", "ecodim", "maternel"],
  },
  {
    nom: "Social",
    icone: "social",
    couleur: "magenta",
    description: "Accompagnement et soutien social des membres.",
    categorie: "Ministère",
    photo: "/images/fonds/besoin.jpg",
    accroche: "Aidez",
    profil: "personnes attentives, prêtes à visiter, écouter et soutenir",
    motsCles: ["aider", "aide", "solidar", "social", "famille", "besoin", "visite", "malade", "soutien", "partage", "distribu", "pauvre", "ecoute", "accompagn"],
  },
  {
    nom: "Service d'ordre",
    icone: "ordre",
    couleur: "orange",
    description:
      "Accueil, orientation et protocole lors des cultes et événements, pour un déroulement serein.",
    categorie: "Ministère",
    photo: "/images/galerie/photo-9.jpg",
    accroche: "Accueillez",
    profil: "personnes souriantes et organisées pour accueillir et orienter",
    motsCles: ["accueil", "accueillir", "protocole", "ordre", "organis", "securite", "placer", "orienter", "porte", "sourire", "recevoir", "hospital"],
  },
];
