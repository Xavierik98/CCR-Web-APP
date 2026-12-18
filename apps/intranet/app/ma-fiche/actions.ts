"use server";

import { prisma, type MaritalStatus, type MemberCategory, type ProfessionalStatus, type ResidencyStatus } from "@ccr/database";
import { redirect } from "next/navigation";
import { checkField } from "@ccr/ui/src/validation";
import { rolesFor } from "@/lib/department-roles";
import { censusSuspended } from "@/lib/campaign";
import { HOW_HEARD } from "@/lib/how-heard";
import { FORM_FUNCTIONS, normalizePhone } from "@/lib/members";
import { RESIDENCY_DOCUMENTS } from "@/lib/residency";
import { pushToModule } from "@/lib/push";
import { rateLimit } from "@/lib/rate-limit";

function text(formData: FormData, key: string, max = 200) {
  const v = String(formData.get(key) ?? "").trim().slice(0, max);
  return v === "" ? null : v;
}

const CATEGORIES = ["MAN", "WOMAN", "CHILD"];
const PRO = ["EMPLOYEE", "ENTREPRENEUR", "STUDENT", "UNEMPLOYED", "OTHER"];

// Formulaire public : la fiche est seulement mise en file d'attente, jamais
// écrite dans la table des membres. Un administrateur la valide ensuite.
export async function submitFiche(formData: FormData) {
  // Champ piège invisible : rempli seulement par les robots.
  if (text(formData, "site_web")) redirect("/ma-fiche?merci=1");
  // Aperçu de validation : jamais envoyé.
  if (formData.get("apercu")) redirect("/ma-fiche?apercu=1&erreur=apercu");
  const isNewcomer = formData.get("profil") === "nouveau";
  // Recensement suspendu : seuls les nouveaux venus peuvent envoyer.
  if (!isNewcomer && (await censusSuspended())) redirect("/ma-fiche?erreur=suspendu&nouveau=1");
  if (!(await rateLimit("ma-fiche", 6, 3600))) redirect("/ma-fiche?erreur=trop");
  const keep = isNewcomer ? "&nouveau=1" : "";
  const heard = text(formData, "howHeard", 80);
  const howHeard = isNewcomer && heard && HOW_HEARD.includes(heard) ? heard : null;
  if (formData.get("consentement") !== "on") redirect(`/ma-fiche?erreur=consentement${keep}`);

  const firstName = text(formData, "firstName", 80);
  const lastName = text(formData, "lastName", 80);
  const rawPhone = text(formData, "phone", 30);
  const email = text(formData, "email", 120)?.toLowerCase() ?? null;
  if (!firstName || !lastName || checkField("name", lastName) || checkField("name", firstName)) redirect(`/ma-fiche?erreur=nom${keep}`);
  if (!rawPhone || checkField("phone", rawPhone)) redirect(`/ma-fiche?erreur=telephone${keep}`);
  if (!email || checkField("email", email)) redirect(`/ma-fiche?erreur=email${keep}`);

  const category = text(formData, "category");
  const pro = text(formData, "professionalStatus");
  const birth = text(formData, "birthDate", 10);
  const neighborhood = text(formData, "neighborhood", 80);
  const street = text(formData, "address", 160);
  const city = text(formData, "city", 60);
  const address = street && city ? `${street}, ${city}` : null;
  const marital = text(formData, "maritalStatus");
  const maritalStatus = marital && ["SINGLE", "MARRIED"].includes(marital) ? (marital as MaritalStatus) : null;
  // Fiche complète exigée pour mettre la base à jour.
  // « Ma fiche » est remplie par un adulte (un enfant ne la remplit pas) ;
  // un parent y déclare ses enfants, inscrits à l'Écodim à la validation.
  if (!category || !["MAN", "WOMAN"].includes(category) || !pro || !PRO.includes(pro) || !birth || !/^\d{4}-\d{2}-\d{2}$/.test(birth) || !neighborhood || !address || !maritalStatus) {
    redirect(`/ma-fiche?erreur=incomplet${keep}`);
  }
  const children: { firstName: string; lastName: string; birthDate: string | null }[] = [];
  for (let i = 0; i < 4; i++) {
    const first = text(formData, `enfant${i}_prenom`, 80);
    if (!first) continue;
    const last = text(formData, `enfant${i}_nom`, 80);
    const born = text(formData, `enfant${i}_naissance`, 10);
    if (checkField("name", first) || (last && checkField("name", last))) redirect(`/ma-fiche?erreur=enfant${keep}`);
    children.push({ firstName: first, lastName: last ?? "", birthDate: born && /^\d{4}-\d{2}-\d{2}$/.test(born) ? born : null });
  }
  // « En attente de dérogation » n'est pas un statut en base : il est gardé
  // dans la note du titre de séjour, comme le numéro de carte.
  const rawStatus = text(formData, "residencyStatus");
  const rs = rawStatus === "DEROGATION" ? null : rawStatus;
  const cardNumber = text(formData, "cardNumber", 40);
  const residencyNote = [
    rawStatus === "DEROGATION" ? "En attente de dérogation (délai de dépôt dépassé)." : null,
    cardNumber ? `N° de carte : ${cardNumber}` : null,
    text(formData, "residencyNote", 1000),
  ].filter(Boolean).join("\n") || null;
  const nationality = text(formData, "nationality", 60);
  const lookingForDepartment = formData.get("chercheService") === "on";
  const allDepartments = await prisma.department.findMany({ select: { id: true, name: true } });
  const wishes = lookingForDepartment
    ? allDepartments.filter((d) => formData.getAll("souhaits").map(String).includes(d.id)).map((d) => d.name)
    : [];
  const message = [
    nationality ? `Nationalité : ${nationality}` : null,
    lookingForDepartment ? `Souhaite servir, ne sait pas encore où.${wishes.length ? ` Départements qui l'attirent : ${wishes.join(", ")}.` : ""}` : null,
    text(formData, "message", 1000),
  ].filter(Boolean).join("\n") || null;
  const rexp = text(formData, "residencyExpiry", 10);
  const docs = new Set<string>(RESIDENCY_DOCUMENTS);
  // Fonctions cochées, prises seulement dans la liste proposée.
  const functions = formData.getAll("functions").map(String).filter((f) => FORM_FUNCTIONS.includes(f));

  // Un département d'appartenance (avec son groupe) et des départements de
  // service, chacun avec un rôle de sa liste.
  const belongs = allDepartments.find((d) => d.id === text(formData, "belongsId"));
  const subgroup = text(formData, "subgroupId", 40);
  const serving = allDepartments.filter((d) => formData.getAll("serves").map(String).includes(d.id));
  const departments: { departmentId: string; role: string | null; subgroupId: string | null; belongs: boolean; serves: boolean }[] = [];
  for (const d of serving) {
    const role = text(formData, `role_${d.id}`, 60);
    if (!role || !rolesFor(d.name).includes(role)) redirect(`/ma-fiche?erreur=role${keep}`);
    departments.push({ departmentId: d.id, role, subgroupId: belongs?.id === d.id ? subgroup : null, belongs: belongs?.id === d.id, serves: true });
  }
  if (belongs && !serving.some((d) => d.id === belongs.id)) {
    departments.push({ departmentId: belongs.id, role: null, subgroupId: subgroup, belongs: true, serves: false });
  }

  const fiche = await prisma.memberSubmission.create({
    data: {
      firstName,
      lastName,
      phone: (() => {
        const n = normalizePhone(rawPhone);
        // Numéro marocain : enregistré au format local 06/07…, comme le fichier existant.
        return n && n.length === 9 ? `0${n}` : rawPhone;
      })(),
      email,
      birthDate: birth && /^\d{4}-\d{2}-\d{2}$/.test(birth) ? new Date(`${birth}T00:00:00Z`) : null,
      neighborhood,
      address,
      maritalStatus,
      residencyStatus: rs && ["VALID", "IN_PROGRESS", "EXPIRED", "NEVER_HAD"].includes(rs) ? (rs as ResidencyStatus) : null,
      residencyExpiry: rexp && /^\d{4}-\d{2}-\d{2}$/.test(rexp) ? new Date(`${rexp}T00:00:00Z`) : null,
      residencyMissing: formData.getAll("residencyMissing").map(String).filter((d) => docs.has(d)),
      residencyNote,
      category: category && CATEGORIES.includes(category) ? (category as MemberCategory) : null,
      professionalStatus: pro && PRO.includes(pro) ? (pro as ProfessionalStatus) : null,
      children,
      functions: [...new Set(functions)],
      departments,
      message,
      isNewcomer,
      howHeard,
    },
  });
  await pushToModule("fiches", { title: isNewcomer ? "Nouveau venu : fiche à valider" : "Nouvelle fiche à valider", body: `${firstName} ${lastName}`, href: `/fiches/${fiche.id}`, tag: `fiche:${fiche.id}` });
  redirect(`/ma-fiche?merci=${isNewcomer ? "nouveau" : "1"}`);
}
