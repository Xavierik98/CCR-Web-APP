import { BadgeBack, BadgeFront } from "@/components/badge-card";
import { PhotoQuick } from "@/components/photo-quick";
import { PrintButton } from "@/components/print-button";
import { Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { buildBadge, myMemberships } from "@/lib/badges";
import { setMemberPhoto } from "../badges/actions";

export const dynamic = "force-dynamic";

// Chacun ne voit et ne télécharge que son propre badge.
export default async function MonBadgePage() {
  const user = await requireUser();
  const badges = (await Promise.all((await myMemberships(user.id)).map((m) => buildBadge(m.id)))).filter((b) => b !== null);
  const me = badges[0];
  return (
    <>
      <div className="print:hidden">
        <PageHeader title="Mon badge" subtitle={badges.length ? "Votre badge officiel. « Télécharger » ouvre l'impression : choisissez « Enregistrer en PDF » pour le garder sur votre téléphone." : undefined} action={badges.length ? <PrintButton label="Télécharger ou imprimer" /> : undefined} />
        {me ? (
          <Card className="mb-8 max-w-xl">
            <h2 className="font-display text-lg font-bold">Ma photo</h2>
            <div className="mt-3">
              <PhotoQuick size="lg" photoUrl={me.photoUrl} initials={`${me.firstName[0] ?? ""}${me.lastName[0] ?? ""}`.toUpperCase()} save={setMemberPhoto.bind(null, me.memberId)} />
            </div>
          </Card>
        ) : (
          <Card className="max-w-xl"><p className="text-sm text-ccr-ink/60">Vous n&rsquo;êtes encore inscrit(e) dans aucun département : le badge est remis aux membres d&rsquo;un département. Parlez-en au responsable du département où vous servez.</p></Card>
        )}
      </div>
      <div className="space-y-10 print:space-y-4">
        {badges.map((b) => (
          <div key={b.code}>
            {badges.length > 1 ? <p className="mb-3 text-center text-xs font-bold uppercase tracking-[0.3em] text-ccr-ink/40 print:hidden">{b.department}</p> : null}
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
