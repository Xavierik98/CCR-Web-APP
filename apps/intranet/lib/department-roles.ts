// Rôles propres à chaque département (utilisable côté serveur et navigateur).
// « Lead » n'est pas un rôle qu'on se donne : le responsable de la Louange
// le désigne pour chaque rassemblement depuis l'intranet.

const key = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const ROLES: { match: RegExp; roles: string[] }[] = [
  { match: /louange|glad/, roles: ["Responsable", "Adjoint", "Chantre", "Choriste", "Musicien"] },
  { match: /ordre|protocole/, roles: ["Responsable", "Adjoint", "Agent d'ordre", "Accueil", "Nettoyage"] },
  { match: /intercession/, roles: ["Responsable", "Adjoint", "Intercesseur"] },
  { match: /communication|media/, roles: ["Responsable", "Adjoint", "Photo et vidéo", "Réseaux sociaux", "Son et projection"] },
  { match: /jeunesse|jccr/, roles: ["Responsable", "Adjoint", "Organisation", "Animation", "Secrétariat", "Gestion des finances"] },
  { match: /ecodim/, roles: ["Responsable", "Adjoint", "Moniteur"] },
  { match: /social/, roles: ["Responsable", "Adjoint", "Bénévole"] },
  { match: /finance|tresor/, roles: ["Responsable", "Adjoint", "Ouvrier"] },
];

// Le même département sur le site et dans l'intranet, même si l'intitulé
// diffère un peu (« Jeunesse (JCCR) » et « Jeunesse »).
export function sameDepartment(a: string, b: string) {
  const [x, y] = [key(a), key(b)];
  const kind = ROLES.find((r) => r.match.test(x));
  return x === y || (!!kind && kind.match.test(y));
}

export function rolesFor(departmentName: string) {
  return ROLES.find((r) => r.match.test(key(departmentName)))?.roles ?? ["Responsable", "Adjoint", "Ouvrier"];
}

// Dans l'intranet, la Louange peut aussi marquer quelqu'un comme lead.
export function intranetRolesFor(departmentName: string) {
  const k = key(departmentName);
  // Appartenance : membre de la Jeunesse, enfant de l'Écodim.
  const roles = [...rolesFor(departmentName), ...(/jeunesse|jccr/.test(k) ? ["Membre"] : []), ...(/ecodim/.test(k) ? ["Enfant"] : [])];
  return /louange|glad/.test(k) ? [...roles, "Lead"] : roles;
}

// Unités proposées dans les états de besoin, selon ce que le département achète.
const UNITS: { match: RegExp; units: string[] }[] = [
  { match: /louange|glad/, units: ["pièce", "lot", "jeu", "mètre", "heure de location", "forfait"] },
  { match: /ordre/, units: ["litre", "bidon", "flacon", "paquet", "rouleau", "sac", "carton", "pièce"] },
  { match: /social/, units: ["kg", "sac", "litre", "bouteille", "paquet", "carton", "boîte", "pièce"] },
  { match: /ecodim/, units: ["pièce", "paquet", "boîte", "rame", "lot", "kg"] },
  { match: /communication|media/, units: ["pièce", "abonnement (mois)", "heure", "impression", "forfait"] },
  { match: /intercession/, units: ["pièce", "bouteille", "litre", "paquet", "forfait"] },
  { match: /jeunesse|jccr/, units: ["personne", "pièce", "lot", "kg", "litre", "forfait"] },
  { match: /finance|tresor/, units: ["pièce", "lot", "mois", "forfait"] },
];
const DEFAULT_UNITS = ["pièce", "lot", "paquet", "carton", "boîte", "kg", "litre", "mètre", "forfait"];

export function unitsFor(departmentName: string | null | undefined) {
  if (!departmentName) return DEFAULT_UNITS;
  return UNITS.find((u) => u.match.test(key(departmentName)))?.units ?? DEFAULT_UNITS;
}
