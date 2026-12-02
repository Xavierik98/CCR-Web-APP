// Liste mise à jour le 25/11 : Coiffure, Couture et stylisme et Patisserie
// retirés. Finance + Trésorerie fusionnés en "Finances". Communication +
// Média + Infographie + Informatique fusionnés en "Communication & Digital".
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
};

export const DEPARTEMENTS: Departement[] = [
  {
    nom: "Louange",
    icone: "louange",
    couleur: "gold",
    description: "Conduite de la louange et de l'adoration pendant les cultes.",
    categorie: "Ministère",
  },
  {
    nom: "Communication & Digital",
    icone: "communication",
    couleur: "blue",
    description:
      "Annonces, réseaux sociaux, conception graphique, son et image des cultes, informatique : tout ce qui fait rayonner et fonctionner techniquement l'église.",
    categorie: "Ministère",
  },
  {
    nom: "Finances",
    icone: "finances",
    couleur: "sky",
    description:
      "Gestion financière et suivi budgétaire de l'église, collecte et suivi des offrandes et engagements.",
    categorie: "Ministère",
  },
  {
    nom: "Intercession",
    icone: "intercession",
    couleur: "night",
    description: "Prière pour l'église, ses membres et la ville : veilles, chaînes de prière et soutien spirituel des cultes.",
    categorie: "Ministère",
  },
  {
    nom: "Jeunesse (JCCR)",
    icone: "jeunesse",
    couleur: "sunny",
    description: "Les jeunes de CCR : louange, formation, service et vraies amitiés, pour porter l'église d'aujourd'hui et de demain.",
    categorie: "Ministère",
  },
  {
    nom: "Écodim",
    icone: "ecodim",
    couleur: "spectrum",
    description: "L'école du dimanche : les enfants découvrent la Bible pendant le culte, avec des moniteurs formés.",
    categorie: "Ministère",
  },
  {
    nom: "Social",
    icone: "social",
    couleur: "magenta",
    description: "Accompagnement et soutien social des membres.",
    categorie: "Ministère",
  },
  {
    nom: "Service d'ordre",
    icone: "ordre",
    couleur: "orange",
    description:
      "Accueil, orientation et protocole lors des cultes et événements, pour un déroulement serein.",
    categorie: "Ministère",
  },
];
