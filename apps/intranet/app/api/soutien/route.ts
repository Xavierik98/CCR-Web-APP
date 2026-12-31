import { prisma } from "@ccr/database";
import { checkField } from "@ccr/ui/src/validation";
import { findDuplicates, normalizePhone } from "@/lib/members";
import { notifySupportRequest } from "@/lib/notify";
import { cors, preflight, rejectRequest } from "@/lib/public-api";
import { rateLimit } from "@/lib/rate-limit";
import { pushToModule } from "@/lib/push";

export const dynamic = "force-dynamic";

// Formulaire « Demande de soutien » du site public (CORS limité au site,
// champ piège contre les robots).
export const OPTIONS = preflight;

const str = (v: unknown, max = 200) => {
  const s = typeof v === "string" ? v.trim().slice(0, max) : "";
  return s === "" ? null : s;
};

export async function POST(request: Request) {
  const headers = cors(request);
  const refused = rejectRequest(request);
  if (refused) return refused;
  if (!(await rateLimit("formulaire-soutien", 6, 3600))) return Response.json({ ok: false, erreur: "Trop d'envois en peu de temps. Réessayez dans une heure." }, { status: 429, headers });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, erreur: "Requête invalide." }, { status: 400, headers });
  }
  if (str(body.site_web)) return Response.json({ ok: true }, { headers });

  const firstName = str(body.firstName, 80);
  const lastName = str(body.lastName, 80);
  const phone = str(body.phone, 30);
  const email = str(body.email, 120)?.toLowerCase() ?? null;
  if (!firstName || !lastName || checkField("name", firstName) || checkField("name", lastName)) {
    return Response.json({ ok: false, erreur: "Nom ou prénom non conforme." }, { status: 400, headers });
  }
  if (!phone || checkField("phone", phone)) {
    return Response.json({ ok: false, erreur: "Numéro de téléphone non conforme. Ex. : +212 6XX XX XX XX" }, { status: 400, headers });
  }
  if (email && checkField("email", email, false)) {
    return Response.json({ ok: false, erreur: "Adresse e-mail non conforme." }, { status: 400, headers });
  }
  const size = Number(body.householdSize);
  const needs = Array.isArray(body.needs) ? body.needs.map((n) => String(n).slice(0, 60)).slice(0, 20) : [];
  const n = normalizePhone(phone);
  const data = {
    firstName,
    lastName,
    phone: n && n.length === 9 ? `0${n}` : phone,
    email,
    neighborhood: str(body.neighborhood, 80),
    householdSize: Number.isFinite(size) && size > 0 ? Math.min(Math.floor(size), 50) : null,
    needs,
    message: str(body.message, 1000),
  };
  // Rattachement automatique à la fiche membre quand le téléphone correspond.
  const match = (await findDuplicates({ firstName, lastName, phone: data.phone, email }, undefined, 1))[0];
  const created = await prisma.supportRequest.create({ data: { ...data, memberId: match && match.score >= 10 ? match.member.id : null } });
  await pushToModule("social", { title: "Nouvelle demande de soutien", body: `${firstName} ${lastName}`, kind: "soutien", href: `/accompagnement-social/demandes/${created.id}`, tag: `soutien:${created.id}` });
  await notifySupportRequest(data);
  return Response.json({ ok: true }, { headers });
}
