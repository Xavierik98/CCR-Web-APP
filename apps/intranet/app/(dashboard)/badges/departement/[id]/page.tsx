import { prisma } from "@ccr/database";
import { notFound, redirect } from "next/navigation";
import { BadgeBack, BadgeFront } from "@/components/badge-card";
import { PrintButton } from "@/components/print-button";
import { PageHeader } from "@/components/ui";
import { requireAccess } from "@/lib/auth";
import { buildBadge } from "@/lib/badges";
import { visibleDepartmentIds } from "@/lib/department-programme";

export const dynamic = "force-dynamic";

// Tous les badges d'un département, recto et verso, prêts à imprimer.
export default async function DepartmentBadgesPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAccess("departements");
  const { id } = await params;
  const visible = await visibleDepartmentIds(user);
  if (visible !== "all" && !visible.includes(id)) redirect("/badges");
  const dept = await prisma.department.findUnique({
    where: { id },
    include: { memberships: { where: { member: { membershipStatus: "ACTIVE", NOT: { category: "CHILD" } } }, select: { id: true }, orderBy: { member: { firstName: "asc" } } } },
  });
  if (!dept) notFound();
  const badges = (await Promise.all(dept.memberships.map((m) => buildBadge(m.id)))).filter((b) => b !== null);
  return (
    <>
      <div className="print:hidden">
        <PageHeader title={`Badges : ${dept.name}`} subtitle={`${badges.length} badge(s), recto et verso côte à côte. Imprimez sur carton, puis découpez et plastifiez.`} back={{ href: "/badges", label: "Badges" }} action={<PrintButton label="Imprimer" />} />
      </div>
      <div className="space-y-10 print:space-y-4">
        {badges.map((b) => (
          <div key={b.code} className="ccr-badge-sheet flex flex-wrap justify-center gap-8 print:gap-4">
            <BadgeFront b={b} />
            <BadgeBack b={b} />
          </div>
        ))}
      </div>
    </>
  );
}
