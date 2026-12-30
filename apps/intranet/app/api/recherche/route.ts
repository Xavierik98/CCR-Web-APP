import { prisma } from "@ccr/database";
import { canView, getVerifiedUser } from "@/lib/auth";
import { fullName } from "@/lib/labels";

export const dynamic = "force-dynamic";

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Recherche du menu : membres et départements, selon les droits du rôle.
export async function GET(request: Request) {
  const user = await getVerifiedUser();
  if (!user) return Response.json({ items: [] }, { status: 401 });
  const words = plain((new URL(request.url).searchParams.get("q") ?? "").slice(0, 80)).split(/\s+/).filter(Boolean);
  if (!words.length) return Response.json({ items: [] });
  const [members, departments] = await Promise.all([
    canView(user.role, "membres") ? prisma.member.findMany({ select: { id: true, firstName: true, lastName: true, title: true, phone: true, neighborhood: true, category: true } }) : [],
    canView(user.role, "departements") ? prisma.department.findMany({ select: { id: true, name: true } }) : [],
  ]);
  const match = (s: string) => {
    const t = plain(s);
    return words.every((w) => t.includes(w));
  };
  const digits = words.join("").replace(/\D/g, "");
  const people = members
    .filter((m) => match(`${m.firstName} ${m.lastName}`) || (digits.length >= 4 && (m.phone ?? "").replace(/\D/g, "").includes(digits)))
    .sort((a, b) => fullName(a).localeCompare(fullName(b), "fr"))
    .slice(0, 12);
  return Response.json(
    {
      items: [
        ...people.map((m) => ({ href: `/membres/${m.id}`, label: fullName(m), sub: [m.category === "CHILD" ? "Enfant" : "Membre", m.neighborhood].filter(Boolean).join(", "), icon: "users" })),
        ...departments.filter((d) => match(d.name)).slice(0, 6).map((d) => ({ href: `/departements/${d.id}`, label: d.name, sub: "Département", icon: "layers" })),
      ],
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
