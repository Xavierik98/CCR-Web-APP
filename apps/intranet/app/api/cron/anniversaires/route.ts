import { prisma } from "@ccr/database";
import { cronAuthorized } from "@/lib/cron-auth";
import { birthdayNames, todaysBirthdays } from "@/lib/birthdays";
import { pushToUsers } from "@/lib/push";

export const dynamic = "force-dynamic";

// Chaque matin (voir vercel.json) : s'il y a des anniversaires aujourd'hui,
// tous les comptes de l'intranet reçoivent une notification pour fêter.
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return new Response("Accès refusé", { status: 401 });
  const list = await todaysBirthdays();
  if (!list.length) return Response.json({ fait: false, raison: "aucun anniversaire aujourd'hui" });
  const names = birthdayNames(list);
  const users = await prisma.user.findMany({ select: { id: true } });
  await pushToUsers(
    users.map((u) => u.id),
    {
      title: list.length > 1 ? `${list.length} anniversaires aujourd'hui` : "Anniversaire aujourd'hui",
      body: `${names.join(", ")} : souhaitons-${list.length > 1 ? "leur" : "lui"} un joyeux anniversaire !`,
      kind: "anniversaires", href: "/anniversaires",
      tag: `anniversaires-${new Date().toISOString().slice(0, 10)}`,
    },
  );
  return Response.json({ fait: true, nombre: list.length });
}
