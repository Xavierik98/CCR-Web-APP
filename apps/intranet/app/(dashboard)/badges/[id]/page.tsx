import { notFound, redirect } from "next/navigation";
import { BadgeBack, BadgeFront } from "@/components/badge-card";
import { MediaField } from "@/components/media-field";
import { PrintButton } from "@/components/print-button";
import { Button, Card, Notice, PageHeader } from "@/components/ui";
import { canEdit, requireAccess } from "@/lib/auth";
import { buildBadge } from "@/lib/badges";
import { canManageDepartment, visibleDepartmentIds } from "@/lib/department-programme";
import { supabaseEnv } from "@/lib/supabase";
import { saveBadgePhoto } from "../actions";

export const dynamic = "force-dynamic";

export default async function BadgePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ photo?: string; erreur?: string }> }) {
  const user = await requireAccess("departements");
  const { id } = await params;
  const { photo, erreur } = await searchParams;
  const b = await buildBadge(id);
  if (!b) notFound();
  const visible = await visibleDepartmentIds(user);
  if (visible !== "all" && !visible.includes(b.departmentId)) redirect("/badges");
  const canPhoto = canEdit(user.role, "membres") || (await canManageDepartment(user, b.departmentId));
  const env = supabaseEnv();
  return (
    <>
      <div className="print:hidden">
        <PageHeader title={`Badge de ${b.firstName} ${b.lastName}`} subtitle={`${b.department} · ${b.code}`} back={{ href: "/badges", label: "Badges" }} action={<PrintButton label="Imprimer le badge" />} />
        {photo ? <Notice>Photo enregistrée.</Notice> : null}
        {erreur === "droit" ? <Notice tone="magenta">Seul le responsable du département peut changer la photo.</Notice> : null}
      </div>
      <div className="ccr-badge-sheet flex flex-wrap justify-center gap-8 print:gap-4">
        <div className="text-center">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-ccr-ink/40 print:hidden">Recto</p>
          <BadgeFront b={b} />
        </div>
        <div className="text-center">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-ccr-ink/40 print:hidden">Verso</p>
          <BadgeBack b={b} />
        </div>
      </div>
      {canPhoto ? (
        <Card className="mx-auto mt-8 max-w-xl print:hidden">
          <h2 className="font-display text-lg font-bold">Photo du badge</h2>
          <p className="mt-1 text-sm text-ccr-ink/60">Photo de face, fond clair, visage bien visible. Elle sert aussi sur la fiche du membre.</p>
          <form action={saveBadgePhoto} className="mt-4 space-y-3">
            <input type="hidden" name="membershipId" value={id} />
            <MediaField name="photoUrl" kind="image" defaultValue={b.photoUrl} supabaseUrl={env?.url ?? null} supabaseKey={env?.key ?? null} />
            <Button type="submit">Enregistrer la photo</Button>
          </form>
        </Card>
      ) : null}
    </>
  );
}
