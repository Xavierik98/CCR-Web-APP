import { prisma } from "@ccr/database";
import { checkField } from "@ccr/ui/src/validation";
import { normalizePhone } from "@/lib/members";
import { cors, preflight, rejectRequest } from "@/lib/public-api";
import { rateLimit } from "@/lib/rate-limit";
import { JOIN_SUBJECT } from "@/lib/join-requests";
import { pushToModule, pushToUsers } from "@/lib/push";
import { siteDepartment } from "@/lib/site-contact";

export const dynamic = "force-dynamic";

export const OPTIONS = preflight;

const str = (v: unknown, max = 200) => {
  const s = typeof v === "string" ? v.trim().slice(0, max) : "";
  return s === "" ? null : s;
};

// Formulaires « Contact » et « Ma communauté a un besoin » du site public :
// le message arrive dans la boîte de réception de l'intranet.
export async function POST(request: Request) {
  const headers = cors(request);
  const refused = rejectRequest(request);
  if (refused) return refused;
  if (!(await rateLimit("formulaire-contact", 8, 3600))) return Response.json({ ok: false, erreur: "Trop d'envois en peu de temps. Réessayez dans une heure." }, { status: 429, headers });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, erreur: "Requête invalide." }, { status: 400, headers });
  }
  if (str(body.site_web)) return Response.json({ ok: true }, { headers });
  const kind = body.kind === "BESOIN" ? "BESOIN" : "CONTACT";
  const lastName = str(body.lastName, 80);
  const firstName = str(body.firstName, 80);
  const phone = str(body.phone, 30);
  const email = str(body.email, 120)?.toLowerCase() ?? null;
  // « Rejoindre ce département » : nom et téléphone suffisent, la demande va
  // au responsable.
  const joining = body.kind === "REJOINDRE";
  const wanted = str(body.department, 120);
  const department = joining && wanted ? await siteDepartment(wanted) : null;
  if (joining && !wanted) return Response.json({ ok: false, erreur: "Choisissez un département." }, { status: 400, headers });
  const message = str(body.message, 3000) ?? (joining ? "Je souhaite rejoindre ce département." : null);
  if (!lastName || !firstName || checkField("name", lastName) || checkField("name", firstName)) {
    return Response.json({ ok: false, erreur: "Nom ou prénom non conforme." }, { status: 400, headers });
  }
  if (!phone || checkField("phone", phone)) {
    return Response.json({ ok: false, erreur: "Numéro de téléphone non conforme. Ex. : +212 6XX XX XX XX" }, { status: 400, headers });
  }
  if (joining ? email && checkField("email", email) : !email || checkField("email", email)) {
    return Response.json({ ok: false, erreur: "Adresse e-mail non conforme. Exemple : prenom.nom@gmail.com" }, { status: 400, headers });
  }
  if (!message) return Response.json({ ok: false, erreur: "Le message est vide." }, { status: 400, headers });
  const n = normalizePhone(phone);
  const created = await prisma.contactMessage.create({
    data: {
      kind,
      lastName,
      firstName,
      phone: n && n.length === 9 ? `0${n}` : phone,
      email,
      subject: joining ? JOIN_SUBJECT : str(body.subject, 120),
      department: department?.name ?? wanted,
      message,
    },
  });
  const leaders = department?.leaders.map((l) => l.user?.id).filter(Boolean) ?? [];
  if (department && leaders.length) {
    await pushToUsers(leaders, { title: `${firstName} veut rejoindre ${department.name}`, body: "Sa demande vous attend sur votre tableau de bord.", kind: "demande", href: "/tableau-de-bord#demandes", tag: `message:${created.id}` });
    return Response.json({ ok: true }, { headers });
  }
  await pushToModule("messages", {
    title: kind === "BESOIN" ? "Nouvelle demande sur le site" : "Nouveau message du site",
    body: `${firstName} ${lastName}${created.subject ? ` : ${created.subject}` : ""}`,
    kind: "message", href: "/messages",
    tag: `message:${created.id}`,
  });
  return Response.json({ ok: true }, { headers });
}
