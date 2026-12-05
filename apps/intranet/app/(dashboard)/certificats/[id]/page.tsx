import { notFound, redirect } from "next/navigation";
import { CertificateSheet } from "@/components/certificate-sheet";
import { PrintButton } from "@/components/print-button";
import { PageHeader } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth";
import { findCertificate, toSheet } from "../load";

export const dynamic = "force-dynamic";

export default async function CertificatPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!canEdit(user.role, "actualites")) redirect("/tableau-de-bord?erreur=role");
  const c = await findCertificate((await params).id);
  if (!c) notFound();
  const sheet = await toSheet(c);
  return (
    <>
      <div className="print:hidden">
        <PageHeader title={c.recipientName} subtitle={`${c.eventName} · code ${c.code}`} back={{ href: "/certificats", label: "Certificats" }} action={<PrintButton label="Imprimer (A4 paysage)" />} />
      </div>
      <div className="overflow-x-auto pb-6 print:overflow-visible print:pb-0">
        <CertificateSheet c={sheet} />
      </div>
    </>
  );
}
