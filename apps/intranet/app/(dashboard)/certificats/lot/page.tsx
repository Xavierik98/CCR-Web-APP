import { prisma } from "@ccr/database";
import { redirect } from "next/navigation";
import { CertificateSheet } from "@/components/certificate-sheet";
import { PrintButton } from "@/components/print-button";
import { PageHeader } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth";
import { toSheet } from "../load";

export const dynamic = "force-dynamic";

// Tous les certificats d'un événement, une page A4 paysage chacun.
export default async function LotPage({ searchParams }: { searchParams: Promise<{ evenement?: string; date?: string }> }) {
  const user = await requireUser();
  if (!canEdit(user.role, "actualites")) redirect("/tableau-de-bord?erreur=role");
  const { evenement, date } = await searchParams;
  if (!evenement || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) redirect("/certificats");
  const list = await prisma.certificate.findMany({ where: { eventName: evenement, eventDate: new Date(`${date}T12:00:00Z`), revokedAt: null }, orderBy: { recipientName: "asc" } });
  const sheets = await Promise.all(list.map(toSheet));
  return (
    <>
      <div className="print:hidden">
        <PageHeader title={evenement!} subtitle={`${sheets.length} certificat(s) valides, un par page.`} back={{ href: "/certificats", label: "Certificats" }} action={<PrintButton label="Imprimer tout (A4 paysage)" />} />
      </div>
      <div className="space-y-8 overflow-x-auto pb-6 print:space-y-0 print:overflow-visible">
        {sheets.map((s) => (
          <CertificateSheet key={s.code} c={s} />
        ))}
      </div>
    </>
  );
}
