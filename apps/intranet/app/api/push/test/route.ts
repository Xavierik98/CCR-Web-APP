import { getVerifiedUser } from "@/lib/auth";
import { pushToUsers } from "@/lib/push";

// Notification d'essai envoyée à la personne connectée (tous ses appareils).
export async function POST() {
  const user = await getVerifiedUser();
  if (!user) return Response.json({ ok: false }, { status: 401 });
  await pushToUsers([user.id], { title: "Notifications activées", body: "Vous recevrez ici les nouveautés de l'intranet CCR.", kind: "test", href: "/tableau-de-bord", tag: "essai" });
  return Response.json({ ok: true });
}
