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
  titre: string;
  motsCles: string[];
};

export const DEPARTEMENTS: Departement[] = [
  {
    nom: "Louange",
    icone: "louange",
    couleur: "gold",
    description: "Choristes et musiciens préparent chaque semaine les chants qui conduisent l'assemblée dans l'adoration.",
    categorie: "Ministère",
    photo: "/images/about/photo-2.jpg",
    titre: "La musique au cœur de nos rassemblements",
    accroche: "Chantez",
    motsCles: ["chant", "chante", "chanter", "musique", "musicien", "instrument", "piano", "guitare", "batterie", "basse", "clavier", "voix", "choriste", "adoration", "louange", "orchestre"],
  },
  {
    nom: "Communication et Média",
    icone: "communication",
    couleur: "blue",
    description: "Annonces, réseaux sociaux, graphisme, son, vidéo et diffusion en direct des rassemblements, informatique.",
    categorie: "Ministère",
    photo: "/images/departements/communication.jpg",
    titre: "Faire rayonner la communauté au-delà de ses murs",
    accroche: "Créez",
    motsCles: ["video", "photo", "camera", "montage", "reseau", "instagram", "facebook", "graphis", "design", "affiche", "son", "sono", "technique", "informatique", "ordinateur", "internet", "media", "communication", "image", "live", "projection"],
  },
  {
    nom: "Finances",
    icone: "finances",
    couleur: "sky",
    description: "Collecte et suivi des offrandes et des engagements, budget des départements, transparence de la gestion.",
    categorie: "Ministère",
    photo: "/images/departements/finances.jpg",
    titre: "Des comptes clairs pour une communauté qui grandit",
    accroche: "Gérez",
    motsCles: ["argent", "compta", "gestion", "gerer", "chiffre", "budget", "finance", "tresor", "offrande", "banque", "calcul", "excel"],
  },
  {
    nom: "Intercession",
    icone: "intercession",
    couleur: "night",
    description: "Veilles, chaînes de prière et soutien spirituel avant et pendant chaque rassemblement.",
    categorie: "Ministère",
    photo: "/images/departements/intercession.jpg",
    titre: "Porter la communauté et la ville devant Dieu",
    accroche: "Priez",
    motsCles: ["prier", "priere", "intercession", "interceder", "veille", "jeune", "jeuner", "spirituel"],
  },
  {
    nom: "Jeunesse (JCCR)",
    icone: "jeunesse",
    couleur: "sunny",
    description: "Louange, formations, sorties et vraies amitiés : les jeunes et les étudiants de CCR grandissent et servent ensemble.",
    categorie: "Ministère",
    photo: "/images/galerie/photo-24.jpg",
    titre: "La communauté d'aujourd'hui et de demain",
    accroche: "Osez",
    motsCles: ["jeune", "jeunesse", "ado", "adolescent", "etudiant", "etude", "universit", "jccr", "amis", "sport"],
  },
  {
    nom: "Écodim",
    icone: "ecodim",
    couleur: "spectrum",
    description: "Pendant le rassemblement, des moniteurs formés accueillent les enfants pour des histoires, des chants et des activités.",
    categorie: "Ministère",
    photo: "/images/departements/ecodim.jpg",
    titre: "La Bible à hauteur d'enfant",
    accroche: "Semez",
    motsCles: ["enfant", "gamin", "petit", "enseign", "ecole", "moniteur", "bible", "histoire", "eduqu", "animation", "dessin", "ecodim", "maternel"],
  },
  {
    nom: "Social",
    icone: "social",
    couleur: "magenta",
    description: "Visites, écoute, aide alimentaire et accompagnement des familles de la communauté qui traversent un besoin.",
    categorie: "Ministère",
    photo: "/images/fonds/besoin.jpg",
    titre: "Personne ne reste seul face à l'épreuve",
    accroche: "Aidez",
    motsCles: ["aider", "aide", "solidar", "social", "famille", "besoin", "visite", "malade", "soutien", "partage", "distribu", "pauvre", "ecoute", "accompagn"],
  },
  {
    nom: "Service d'ordre",
    icone: "ordre",
    couleur: "orange",
    description: "À l'entrée, au placement et au protocole, l'équipe veille au bon déroulement des rassemblements et des événements.",
    categorie: "Ministère",
    photo: "/images/galerie/photo-9.jpg",
    titre: "Chaque visiteur reçu comme un invité",
    accroche: "Accueillez",
    motsCles: ["accueil", "accueillir", "protocole", "ordre", "organis", "securite", "placer", "orienter", "porte", "sourire", "recevoir", "hospital"],
  },
];
