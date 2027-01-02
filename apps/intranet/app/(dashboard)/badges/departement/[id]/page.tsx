import { prisma } from "@ccr/database";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BadgeBack, BadgeFront } from "@/components/badge-card";
import { PrintButton } from "@/components/print-button";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { buildBadge, numberBadges } from "@/lib/badges";
import { canManageDepartment } from "@/lib/department-programme";
import { PhotoQuick } from "@/components/photo-quick";
import { setMemberPhoto } from "../../actions";
import { NOT_CHILD } from "@/lib/follow-up";

export const dynamic = "force-dynamic";

// Tous les badges d'un département, recto et verso, prêts à imprimer.
export default async function DepartmentBadgesPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  // Réservé au responsable du département (et à la direction).
  if (!(await canManageDepartment(user, id))) redirect("/badges");
  const dept = await prisma.department.findUnique({
    where: { id },
    include: { memberships: { where: { member: { membershipStatus: "ACTIVE", ...NOT_CHILD } }, select: { id: true }, orderBy: { member: { firstName: "asc" } } } },
  });
  if (!dept) notFound();
  await numberBadges(dept.id, dept.memberships.map((m) => m.id));
  const badges = (await Promise.all(dept.memberships.map(async (m) => {
    const b = await buildBadge(m.id);
    return b ? { ...b, membershipId: m.id } : null;
  }))).filter((b) => b !== null);
  return (
    <>
      <div className="print:hidden">
        <PageHeader title={`Badges : ${dept.name}`} subtitle={`${badges.length} badge(s), recto et verso côte à côte. Touchez le rond d'une personne pour ajouter sa photo. Imprimez sur carton, puis découpez et plastifiez.`} back={{ href: "/badges", label: "Badges" }} action={<PrintButton label="Imprimer" />} />
      </div>
      <div className="space-y-10 print:space-y-4">
        {badges.map((b) => (
          <div key={b.code}>
            <div className="mb-3 flex flex-wrap items-center justify-center gap-3 text-sm print:hidden">
              <PhotoQuick photoUrl={b.photoUrl} initials={`${b.firstName[0] ?? ""}${b.lastName[0] ?? ""}`.toUpperCase()} gradient={`linear-gradient(135deg, ${b.from}, ${b.to})`} save={setMemberPhoto.bind(null, b.memberId)} />
              <span className="font-semibold">{b.firstName} {b.lastName}</span>
              {b.photoUrl ? null : <span className="text-xs font-semibold text-ccr-gold-deep">sans photo : touchez le rond</span>}
              <Link href={`/badges/${b.membershipId}?imprimer=1`} className="rounded-full border border-ccr-ink/15 bg-white px-3 py-1 text-xs font-semibold hover:border-ccr-ink">Imprimer ce badge seul</Link>
              <Link href={`/badges/${b.membershipId}#photo`} className="text-xs font-semibold text-ccr-blue hover:underline">Lien photo pour {b.firstName}</Link>
            </div>
            <div className="ccr-badge-sheet flex flex-wrap justify-center gap-8 print:gap-4">
              <BadgeFront b={b} />
              <BadgeBack b={b} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
