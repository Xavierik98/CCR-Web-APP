import { prisma, type FollowUpStatus } from "@ccr/database";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button, ButtonLink, Card, Input, Notice, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { FOLLOW_UP, FOLLOW_UP_ORDER, NOT_CHILD, ledGroupId, newcomersWithoutGroup, seesFollowUp, supervisesFollowUp } from "@/lib/follow-up";
import { formatDate, fullName } from "@/lib/labels";
import { saveGroup } from "../departements/actions";
import { assignNewcomers, setFollowUp } from "./actions";

export const dynamic = "force-dynamic";

function Progress({ counts, total }: { counts: Partial<Record<FollowUpStatus | "NONE", number>>; total: number }) {
  if (!total) return <div className="h-2 rounded-full bg-ccr-ink/5" />;
  return (
    <div className="flex h-2 overflow-hidden rounded-full bg-ccr-ink/5" aria-hidden="true">
      {FOLLOW_UP_ORDER.map((s) =>
        counts[s] ? <span key={s} className={FOLLOW_UP[s].bar} style={{ width: `${(100 * counts[s]!) / total}%` }} /> : null,
      )}
    </div>
  );
}

// Suivi pastoral : les groupes, leur responsable et l'avancement de chaque
// personne suivie. Visible par tous les responsables de suivi ; chacun met à
// jour son groupe, la supervision (pasteur) peut tout modifier et répartir.
export default async function SuiviPage({ searchParams }: { searchParams: Promise<{ enregistre?: string; erreur?: string; attribues?: string }> }) {
  const user = await requireUser();
  if (!(await seesFollowUp(user))) redirect("/tableau-de-bord?erreur=role");
  const { enregistre, erreur, attribues } = await searchParams;
  const supervise = supervisesFollowUp(user);
  const mine = await ledGroupId(user);

  const [groups, sansGroupe, nouveauxSansGroupe] = await Promise.all([
    prisma.group.findMany({
      orderBy: { name: "asc" },
      include: {
        leader: { select: { firstName: true, lastName: true } },
        members: {
          where: { membershipStatus: "ACTIVE" },
          orderBy: { firstName: "asc" },
          select: { id: true, firstName: true, lastName: true, followUpStatus: true, followUpNote: true, followUpAt: true },
        },
      },
    }),
    supervise ? prisma.member.count({ where: { membershipStatus: "ACTIVE", groupId: null, ledGroup: { is: null }, ...NOT_CHILD } }) : 0,
    supervise ? newcomersWithoutGroup().then((l) => l.length) : 0,
  ]);
  // Mon groupe en premier.
  groups.sort((a, b) => Number(b.id === mine) - Number(a.id === mine));

  const all = groups.flatMap((g) => g.members);
  const total = all.length;
  const counts: Partial<Record<FollowUpStatus | "NONE", number>> = {};
  for (const m of all) counts[m.followUpStatus ?? "NONE"] = (counts[m.followUpStatus ?? "NONE"] ?? 0) + 1;

  return (
    <>
      <PageHeader
        title="Suivi"
        subtitle={supervise ? "Supervision : répartition des personnes et avancement de tous les groupes." : "Avancement de tous les groupes de suivi ; vous mettez à jour le vôtre."}
      />
      {enregistre ? <Notice>Avancement enregistré.</Notice> : null}
      {attribues ? <Notice>{attribues} nouveau(x) attribué(s) automatiquement à un groupe de suivi.</Notice> : null}
      {erreur === "droit" ? <Notice tone="magenta">Seul le responsable du groupe ou la supervision peut modifier cet avancement.</Notice> : null}

      <Card className="mb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold">Vue d&rsquo;ensemble</h2>
          <p className="text-sm text-ccr-ink/70">{total} personne(s) suivie(s) dans {groups.length} groupe(s)</p>
        </div>
        <div className="mt-3">
          <Progress counts={counts} total={total} />
        </div>
        <ul className="mt-3 flex flex-wrap gap-2 text-xs">
          {FOLLOW_UP_ORDER.map((s) => (
            <li key={s} className={`rounded-full px-2.5 py-1 font-semibold ${FOLLOW_UP[s].chip}`}>
              {FOLLOW_UP[s].label} : {counts[s] ?? 0}
            </li>
          ))}
          <li className="rounded-full border border-dashed border-ccr-ink/20 px-2.5 py-1 font-semibold text-ccr-ink/70">Sans niveau : {counts.NONE ?? 0}</li>
        </ul>
        <p className="mt-3 text-xs text-ccr-ink/70">
          Chaque nouveau dont la fiche est validée (ou ajouté à la main) est confié automatiquement à un groupe : celui de son quartier, sinon celui qui suit le moins de personnes. Le responsable reçoit une tâche.
        </p>
        {supervise && sansGroupe ? (
          <p className="mt-2 text-sm text-ccr-magenta">{sansGroupe} membre(s) actif(s) (hors enfants) ne sont dans aucun groupe de suivi.</p>
        ) : null}
        {supervise && nouveauxSansGroupe ? (
          <form action={assignNewcomers} className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-ccr-gold/10 px-3 py-2.5">
            <span className="flex-1 text-sm">{nouveauxSansGroupe} nouveau(x) venu(s) par « Ma fiche » sans groupe de suivi.</span>
            <Button type="submit">Les attribuer maintenant</Button>
          </form>
        ) : null}
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        {groups.map((g) => {
          const editable = supervise || g.id === mine;
          const c: Partial<Record<FollowUpStatus | "NONE", number>> = {};
          for (const m of g.members) c[m.followUpStatus ?? "NONE"] = (c[m.followUpStatus ?? "NONE"] ?? 0) + 1;
          return (
            <Card key={g.id} className={g.id === mine ? "ring-2 ring-ccr-gold/50" : ""}>
              <div id={`groupe-${g.id}`} className="flex flex-wrap items-baseline justify-between gap-2 scroll-mt-24">
                <div>
                  <h2 className="font-display text-lg font-bold">{g.name}</h2>
                  <p className="text-xs text-ccr-ink/70">
                    {g.leader ? fullName(g.leader) : "Responsable à désigner"}
                    {g.id === mine ? " (votre groupe)" : ""}
                  </p>
                </div>
                {supervise ? (
                  <Link href={`/departements/groupes/${g.id}`} className="text-xs font-semibold text-ccr-magenta hover:underline">
                    Répartir les personnes
                  </Link>
                ) : null}
              </div>
              <div className="mt-3">
                <Progress counts={c} total={g.members.length} />
              </div>
              <ul className="mt-3 divide-y divide-ccr-ink/5">
                {g.members.length === 0 ? <li className="py-2 text-sm text-ccr-ink/70">Personne dans ce groupe.</li> : null}
                {g.members.map((m) => (
                  <li key={m.id} className="py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 flex-1 text-sm font-semibold">{fullName(m)}</span>
                      {m.followUpStatus ? (
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${FOLLOW_UP[m.followUpStatus].chip}`}>{FOLLOW_UP[m.followUpStatus].label}</span>
                      ) : (
                        <span className="rounded-full border border-dashed border-ccr-ink/20 px-2 py-0.5 text-[11px] text-ccr-ink/70">Sans niveau</span>
                      )}
                    </div>
                    {m.followUpNote || m.followUpAt ? (
                      <p className="mt-0.5 text-xs text-ccr-ink/70">
                        {m.followUpNote}
                        {m.followUpAt ? <span className="text-ccr-ink/65"> (le {formatDate(m.followUpAt)})</span> : null}
                      </p>
                    ) : null}
                    {editable ? (
                      <form action={setFollowUp} className="mt-1.5 flex flex-wrap gap-2">
                        <input type="hidden" name="memberId" value={m.id} />
                        <select
                          name="status"
                          defaultValue={m.followUpStatus ?? ""}
                          required
                          className="rounded-lg border border-ccr-ink/15 bg-white px-2 py-1.5 text-sm"
                          aria-label={`Niveau de suivi de ${fullName(m)}`}
                        >
                          <option value="" disabled>Niveau…</option>
                          {FOLLOW_UP_ORDER.map((s) => (
                            <option key={s} value={s}>{FOLLOW_UP[s].label}</option>
                          ))}
                        </select>
                        <Input aria-label="Note (facultative)" name="note" defaultValue={m.followUpNote ?? ""} placeholder="Note (facultative)" className="mt-0 min-w-0 flex-1" />
                        <Button type="submit" variant="secondary">OK</Button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>

      {supervise ? (
        <Card className="mt-6">
          <h2 className="font-display text-lg font-bold">Nouveau groupe de suivi</h2>
          <form action={saveGroup} className="mt-3 flex flex-wrap gap-3">
            <Input aria-label="Nom du groupe de suivi" name="name" placeholder="Ex. Suivi de Divin" required className="mt-0 flex-1" />
            <Button type="submit">Créer</Button>
          </form>
          <p className="mt-2 text-xs text-ccr-ink/70">Ensuite : « Répartir les personnes » pour choisir le responsable et les membres du groupe.</p>
        </Card>
      ) : null}
      {!supervise && !groups.length ? <ButtonLink href="/tableau-de-bord" variant="secondary">Retour</ButtonLink> : null}
    </>
  );
}
