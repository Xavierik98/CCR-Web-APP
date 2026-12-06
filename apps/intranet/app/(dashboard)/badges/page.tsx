import { prisma } from "@ccr/database";
import Link from "next/link";
import { Card, PageHeader } from "@/components/ui";
import { requireAccess } from "@/lib/auth";
import { badgeTheme } from "@/lib/badges";
import { PhotoQuick } from "@/components/photo-quick";
import { setMemberPhoto } from "./actions";
import { visibleDepartmentIds } from "@/lib/department-programme";
import { fullName } from "@/lib/labels";
import { NOT_CHILD } from "@/lib/follow-up";

export const dynamic = "force-dynamic";

// Badges officiels, un modèle par département (couleurs du logo).
export default async function BadgesPage() {
  const user = await requireAccess("departements");
  const visible = await visibleDepartmentIds(user);
  const departments = await prisma.department.findMany({
    where: visible === "all" ? {} : { id: { in: visible } },
    orderBy: { name: "asc" },
    include: {
      memberships: {
        where: { member: { membershipStatus: "ACTIVE", ...NOT_CHILD } },
        include: { member: { select: { firstName: true, lastName: true, photoUrl: true } } },
        orderBy: { member: { firstName: "asc" } },
      },
    },
  });
  return (
    <>
      <PageHeader title="Badges" subtitle="Un badge par membre et par département, aux couleurs de son équipe. Le badge du service d'ordre porte au verso le QR code de présence : chaque pointage fait avec lui est attribué à son porteur." />
      <Card className="mb-6">
        <h2 className="font-display text-lg font-bold">Les photos des badges</h2>
        <ol className="mt-2 space-y-1 text-sm text-ccr-ink/70">
          <li><strong>Directement ici :</strong> touchez le rond à gauche d&rsquo;un nom (le « + » orange signale une photo manquante), prenez ou choisissez la photo : elle est enregistrée tout de suite sur le badge.</li>
          <li><strong>Par le membre lui-même :</strong> ouvrez son badge, puis « Envoyer le lien photo » : il reçoit sur WhatsApp un lien personnel, prend sa photo, et elle arrive aussitôt sur son badge.</li>
          <li><strong>Imprimer un seul badge :</strong> touchez le nom, puis « Imprimer le badge », ou le bouton d&rsquo;impression à droite du nom.</li>
        </ol>
      </Card>
      <div className="space-y-6">
        {departments.map((d) => {
          const t = badgeTheme(d.name);
          return (
            <Card key={d.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="h-8 w-8 rounded-xl" style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }} />
                  <div>
                    <h2 className="font-display text-lg font-bold">{d.name}</h2>
                    <p className="text-xs text-ccr-ink/55">Code CCR-{t.code}{t.protocol ? " · QR code de présence au verso" : ""}</p>
                  </div>
                </div>
                {d.memberships.length ? (
                  <Link href={`/badges/departement/${d.id}`} className="rounded-full bg-ccr-ink px-4 py-2 text-sm font-semibold text-ccr-cream hover:bg-ccr-ink/85">
                    Imprimer tous les badges
                  </Link>
                ) : null}
              </div>
              {d.memberships.length ? (
                <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {d.memberships.map((m) => (
                    <li key={m.id} className="flex items-center gap-1.5">
                      <PhotoQuick photoUrl={m.member.photoUrl} initials={(m.member.firstName[0] ?? "") + (m.member.lastName[0] ?? "")} gradient={`linear-gradient(135deg, ${t.from}, ${t.to})`} save={setMemberPhoto.bind(null, m.memberId)} />
                      <Link href={`/badges/${m.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-ccr-ink/10 bg-white px-3 py-2.5 hover:border-ccr-gold">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{fullName(m.member)}</span>
                          <span className="block text-xs text-ccr-ink/55">{m.role ?? "Membre"}{m.badgeNumber ? ` · CCR-${t.code}-${String(m.badgeNumber).padStart(3, "0")}` : ""}</span>
                        </span>
                        {m.member.photoUrl ? null : <span className="text-[10px] font-semibold text-ccr-orange">sans photo</span>}
                      </Link>
                      <Link href={`/badges/${m.id}?imprimer=1`} title={`Imprimer le badge de ${fullName(m.member)}`} aria-label={`Imprimer le badge de ${fullName(m.member)}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-ccr-ink/10 bg-white text-ccr-ink/60 hover:border-ccr-gold hover:text-ccr-ink">
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2M7 14h10v7H7z" /></svg>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-ccr-ink/55">Personne dans ce département pour l&rsquo;instant.</p>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}
