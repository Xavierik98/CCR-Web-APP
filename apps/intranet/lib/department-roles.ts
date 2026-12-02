// Rôles propres à chaque département (utilisable côté serveur et navigateur).
// « Lead » n'est pas un rôle qu'on se donne : le responsable de la Louange
// le désigne pour chaque culte depuis l'intranet.

const key = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const ROLES: { match: RegExp; roles: string[] }[] = [
  { match: /louange|glad/, roles: ["Responsable", "Adjoint", "Chantre", "Choriste", "Musicien"] },
  { match: /ordre/, roles: ["Responsable", "Adjoint", "Agent d'ordre", "Accueil", "Nettoyage"] },
  { match: /intercession/, roles: ["Responsable", "Adjoint", "Intercesseur"] },
  { match: /communication|media/, roles: ["Responsable", "Adjoint", "Photo et vidéo", "Réseaux sociaux", "Son et projection"] },
  { match: /jeunesse|jccr/, roles: ["Responsable", "Adjoint", "Membre"] },
  { match: /ecodim/, roles: ["Responsable", "Adjoint", "Moniteur"] },
  { match: /social/, roles: ["Responsable", "Adjoint", "Bénévole"] },
  { match: /finance|tresor/, roles: ["Responsable", "Adjoint", "Membre"] },
];

export function rolesFor(departmentName: string) {
  return ROLES.find((r) => r.match.test(key(departmentName)))?.roles ?? ["Responsable", "Adjoint", "Membre"];
}

// Dans l'intranet, la Louange peut aussi marquer quelqu'un comme lead.
export function intranetRolesFor(departmentName: string) {
  const roles = rolesFor(departmentName);
  return /louange|glad/.test(key(departmentName)) ? [...roles, "Lead"] : roles;
}
