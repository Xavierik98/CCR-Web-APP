import type {
  ContentStatus,
  MemberCategory,
  MembershipStatus,
  ProfessionalStatus,
  ResidencyStatus,
  MaritalStatus,
} from "@ccr/database";

export const CATEGORY_LABELS: Record<MemberCategory, string> = {
  MAN: "Homme",
  WOMAN: "Femme",
  CHILD: "Enfant",
};

export const STATUS_LABELS: Record<MembershipStatus, string> = {
  ACTIVE: "Actif",
  INACTIVE: "Inactif",
  DEPARTED: "Parti",
};

const STATUS_LABELS_FEMININ: Record<MembershipStatus, string> = { ACTIVE: "Active", INACTIVE: "Inactive", DEPARTED: "Partie" };

// Statut accordé au féminin pour les femmes.
export function statusLabel(status: MembershipStatus, category: MemberCategory | null) {
  return category === "WOMAN" ? STATUS_LABELS_FEMININ[status] : STATUS_LABELS[status];
}

export const PROFESSIONAL_LABELS: Record<ProfessionalStatus, string> = {
  EMPLOYEE: "Salarié",
  ENTREPRENEUR: "Entrepreneur",
  STUDENT: "Étudiant",
  UNEMPLOYED: "Sans emploi",
  OTHER: "Autre",
};

export const MARITAL_LABELS: Record<MaritalStatus, string> = {
  SINGLE: "Célibataire",
  MARRIED: "Marié(e)",
};

export const RESIDENCY_LABELS: Record<ResidencyStatus, string> = {
  VALID: "Carte de séjour valide",
  IN_PROGRESS: "Procédure en cours (récépissé)",
  EXPIRED: "Carte expirée",
  NEVER_HAD: "Sans carte de séjour",
};

export const CONTENT_STATUS_LABELS: Record<ContentStatus, string> = {
  DRAFT: "Brouillon",
  PENDING_REVIEW: "En attente",
  APPROVED: "Validé",
  PUBLISHED: "Publié",
  ARCHIVED: "Archivé",
};

// Nom affiché : titre d'usage (s'il est connu), prénom, nom.
export function fullName(m: { firstName: string; lastName: string; title?: string | null }) {
  return [m.title, m.firstName, m.lastName].filter(Boolean).join(" ");
}

export const TITLES = ["Pasteur", "Apôtre", "Ancien", "Diacre", "Diaconesse", "Maman", "Papa", "Mme", "M.", "Frère", "Sœur"];

export function formatDate(d: Date | null | undefined) {
  return d
    ? d.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric", timeZone: "Africa/Casablanca" })
    : "";
}

// Valeur pour un <input type="date"> (AAAA-MM-JJ), sans décalage de fuseau.
export function toDateInput(d: Date | null | undefined) {
  return d ? d.toISOString().slice(0, 10) : "";
}

// Valeur d'un formulaire ou d'une adresse, seulement si elle fait partie de
// la liste (une valeur trafiquée est ignorée au lieu de faire échouer la page).
export function oneOf<T extends string>(labels: Record<T, string>, v: string | null | undefined): T | null {
  return v && Object.hasOwn(labels, v) ? (v as T) : null;
}
