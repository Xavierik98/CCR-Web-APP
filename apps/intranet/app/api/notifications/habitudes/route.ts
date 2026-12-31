import { getVerifiedUser } from "@/lib/auth";
import { forgetHabits, isKind, learn, noteActive, noteKind } from "@/lib/habits";
import { rejectRequest } from "@/lib/public-api";

export const dynamic = "force-dynamic";

// Ce que la personne connectée apprend à sa sonnerie : elle utilise
// l'intranet à cette heure, elle a reçu ou ouvert une alerte, elle règle.
export async function POST(request: Request) {
  const refused = rejectRequest(request);
  if (refused) return refused;
  const user = await getVerifiedUser();
  if (!user) return Response.json({ ok: false }, { status: 401 });
  const b = (await request.json().catch(() => ({}))) as { quoi?: string; sortes?: unknown; adapter?: unknown };
  const kinds = (Array.isArray(b.sortes) ? b.sortes : []).filter(isKind).slice(0, 5);
  if (b.quoi === "actif") await learn(user.id, noteActive);
  else if (b.quoi === "recu" || b.quoi === "ouvert") await learn(user.id, (h) => kinds.forEach((k) => noteKind(h, k, b.quoi === "recu" ? "received" : "opened")));
  else if (b.quoi === "reglage") await learn(user.id, (h) => void (h.adapt = b.adapter === true));
  else if (b.quoi === "oublier") await forgetHabits(user.id);
  else return Response.json({ ok: false }, { status: 400 });
  return Response.json({ ok: true });
}
