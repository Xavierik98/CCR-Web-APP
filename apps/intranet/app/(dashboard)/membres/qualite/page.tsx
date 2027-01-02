import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Card, Notice, PageHeader } from "@/components/ui";
import { requireAccess } from "@/lib/auth";
import { CATEGORY_LABELS, formatDate, fullName } from "@/lib/labels";
import { findAllDuplicates, findFixes, type Fiche, type Pair } from "@/lib/quality";
import { findPostGaps } from "@/lib/posts";
import { applyFixes, applyPosts, mergeAllSure, mergePair, notDuplicates, settlePost } from "./actions";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ERREURS: Record<string, string> = {
  absente: "Une de ces fiches a déjà été fusionnée ou supprimée.",
  comptes: "Ces deux fiches ont chacune un accès à l'intranet : retirez d'abord l'accès de trop, puis fusionnez.",
  departement: "Choisissez le département où cette personne sert.",
  droit: "La fusion groupée est réservée au super administrateur.",
};
const SHOWN = 40;

function FicheBox({ f, kept }: { f: Fiche; kept: boolean }) {
  const details = [f.category ? CATEGORY_LABELS[f.category] : null, f.phone, f.email, f.birthDate ? `né(e) le ${formatDate(f.birthDate)}` : null, f.neighborhood].filter(Boolean);
  return (
    <div className={`min-w-0 rounded-2xl p-3.5 ring-1 ${kept ? "bg-ccr-gold/10 ring-ccr-gold/35" : "bg-white/60 ring-ccr-ink/10"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/membres/${f.id}`} className="font-semibold hover:text-ccr-magenta">{fullName(f)}</Link>
        <Badge tone={kept ? "gold" : "neutral"}>{kept ? "Fiche gardée" : "Fiche fusionnée"}</Badge>
        {f.account ? <Badge tone="blue">Accès intranet</Badge> : null}
      </div>
      <p className="mt-1 break-words text-xs leading-relaxed text-ccr-ink/65">{details.length ? details.join(" · ") : "Aucun autre renseignement"}</p>
      <p className="text-xs text-ccr-ink/70">{f.presences} présence{f.presences > 1 ? "s" : ""}, ajoutée le {formatDate(f.createdAt)}</p>
    </div>
  );
}

function PairRow({ p }: { p: Pair }) {
  return (
    <li className="py-4">
      <div className="grid gap-2 md:grid-cols-2">
        <FicheBox f={p.keep} kept />
        <FicheBox f={p.remove} kept={false} />
      </div>
      <form className="mt-2 flex flex-wrap items-center gap-2">
        <input type="hidden" name="keepId" value={p.keep.id} />
        <input type="hidden" name="removeId" value={p.remove.id} />
        <span className="mr-auto text-xs text-ccr-ink/70">{p.reasons.join(", ")}</span>
        <button type="submit" formAction={notDuplicates} className="rounded-full px-3.5 py-2 text-xs font-semibold text-ccr-ink/65 hover:text-ccr-ink">Deux personnes différentes</button>
        <ConfirmButton formAction={mergePair} message={`Fusionner les deux fiches de ${p.keep.firstName} ${p.keep.lastName} ?`} className="rounded-full bg-ccr-ink px-4 py-2 text-xs font-semibold text-ccr-cream">Fusionner</ConfirmButton>
      </form>
    </li>
  );
}

export default async function QualitePage({ searchParams }: { searchParams: Promise<{ fusion?: string; ignore?: string; corrige?: string; postes?: string; erreur?: string }> }) {
  const user = await requireAccess("membres", "edit");
  const { fusion, ignore, corrige, postes, erreur } = await searchParams;
  const [pairs, fixes, posts] = await Promise.all([findAllDuplicates(), findFixes(), findPostGaps()]);
  const auto = posts.missing.length + posts.roles.length;
  const sure = pairs.filter((p) => p.sure);
  const maybe = pairs.filter((p) => !p.sure);
  return (
    <>
      <PageHeader title="Qualité des fiches" subtitle="Postes à accorder, doublons à fusionner et écritures à harmoniser. Aucune fusion sans votre validation." back={{ href: "/membres", label: "Membres" }} />
      {fusion ? <Notice>{Number(fusion) > 1 ? `${Number(fusion)} doublons fusionnés.` : Number(fusion) === 1 ? "Doublon fusionné." : "Aucun doublon fusionné."} Présences, départements, enfants et engagements ont été regroupés.</Notice> : null}
      {ignore ? <Notice>C&rsquo;est noté : ces deux personnes ne seront plus proposées.</Notice> : null}
      {corrige ? <Notice>{Number(corrige) || 0} fiche(s) harmonisée(s).</Notice> : null}
      {postes !== undefined ? <Notice>{Number(postes) ? "Postes et responsabilités mis à jour partout." : "Tout était déjà à jour."}</Notice> : null}
      {erreur && ERREURS[erreur] ? <Notice tone="magenta">{ERREURS[erreur]}</Notice> : null}

      <Card className="mb-5">
        <span id="postes" className="block scroll-mt-24" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold">Postes et responsabilités : {posts.gaps.length + auto}</h2>
            <p className="text-sm text-ccr-ink/65">Le poste dans le département fait foi : la fiche, le badge, le site et les accès le suivent. Ce qui ne demande aucun choix est aussi accordé tout seul chaque matin.</p>
          </div>
          {auto ? (
            <form action={applyPosts}>
              <SubmitButton className="rounded-full bg-ccr-ink px-5 py-2.5 text-sm font-semibold text-ccr-cream" pendingLabel="Mise à jour…">Accorder {auto} fiche{auto > 1 ? "s" : ""}</SubmitButton>
            </form>
          ) : null}
        </div>
        {posts.gaps.length ? (
          <ul className="mt-3 divide-y divide-ccr-ink/10">
            {posts.gaps.map((g) => (
              <li key={`${g.memberId}-${g.claim}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm">
                <span className="min-w-0 flex-1 basis-64">
                  <Link href={`/membres/${g.memberId}`} className="font-semibold hover:text-ccr-magenta">{g.name}</Link>
                  <span className="block text-xs text-ccr-ink/70">
                    Sa fiche dit « {g.claim} », {g.departments.length ? `mais son poste est : ${g.departments.map((d) => `${d.role ?? "Membre"} (${d.name})`).join(", ")}.` : "mais il ou elle n'est dans aucun département."}
                  </span>
                </span>
                {g.level ? (
                  <form action={settlePost} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="memberId" value={g.memberId} />
                    <input type="hidden" name="claim" value={g.claim} />
                    <input type="hidden" name="choix" value="nommer" />
                      <select name="departmentId" aria-label={`Département de ${g.name}`} defaultValue={g.departmentId ?? ""} className="rounded-xl border border-ccr-ink/15 bg-white px-3 py-2 text-sm">
                        <option value="">Choisir le département…</option>
                        {posts.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                      <button type="submit" className="rounded-full bg-ccr-gold px-4 py-2 text-xs font-semibold text-ccr-ink">Nommer {g.level === "lead" ? "responsable" : "adjoint(e)"}</button>
                  </form>
                ) : null}
                <form action={settlePost}>
                  <input type="hidden" name="memberId" value={g.memberId} />
                  <input type="hidden" name="claim" value={g.claim} />
                  <input type="hidden" name="choix" value="retirer" />
                  <button type="submit" className="rounded-full px-3 py-2 text-xs font-semibold text-ccr-ink/70 hover:text-ccr-magenta">Retirer la mention</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-ccr-ink/70">{auto ? "Un clic suffit, aucun choix à faire." : "Tous les postes sont accordés."}</p>
        )}
      </Card>

      <Card className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold">Doublons certains : {sure.length}</h2>
            <p className="text-sm text-ccr-ink/65">Même nom complet, confirmé par le téléphone, l&rsquo;e-mail ou la date de naissance.</p>
          </div>
          {sure.length && user.role === "SUPER_ADMIN" ? (
            <form action={mergeAllSure}>
              <ConfirmButton message={`Fusionner les ${sure.length} doublons certains ? Une copie des fiches retirées est gardée 90 jours.`} className="rounded-full bg-ccr-gold px-5 py-2.5 text-sm font-semibold text-ccr-ink">Tout fusionner</ConfirmButton>
            </form>
          ) : null}
        </div>
        {sure.length ? <ul className="mt-2 divide-y divide-ccr-ink/10">{sure.slice(0, SHOWN).map((p) => <PairRow key={p.key} p={p} />)}</ul> : <p className="mt-3 text-sm text-ccr-ink/70">Aucun doublon certain.</p>}
      </Card>

      <Card className="mb-5">
        <h2 className="font-display text-xl font-bold">À vérifier : {maybe.length}</h2>
        <p className="text-sm text-ccr-ink/65">Noms identiques ou proches. Regardez les deux fiches avant de choisir.</p>
        {maybe.length ? <ul className="mt-2 divide-y divide-ccr-ink/10">{maybe.slice(0, SHOWN).map((p) => <PairRow key={p.key} p={p} />)}</ul> : <p className="mt-3 text-sm text-ccr-ink/70">Rien à vérifier.</p>}
        {maybe.length > SHOWN ? <p className="mt-3 text-xs text-ccr-ink/70">Les {maybe.length - SHOWN} suivants apparaîtront au fur et à mesure.</p> : null}
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold">Écritures à harmoniser : {fixes.length}</h2>
            <p className="text-sm text-ccr-ink/65">Majuscules, espaces en trop, format des téléphones, noms de quartier, catégorie déduite du titre.</p>
          </div>
          {fixes.length ? (
            <form action={applyFixes}>
              <SubmitButton className="rounded-full bg-ccr-ink px-5 py-2.5 text-sm font-semibold text-ccr-cream" pendingLabel="Correction…">Tout corriger</SubmitButton>
            </form>
          ) : null}
        </div>
        {fixes.length ? (
          <ul className="mt-3 max-h-[28rem] divide-y divide-ccr-ink/10 overflow-auto">
            {fixes.map((f) => (
              <li key={f.id} className="flex flex-wrap gap-x-4 gap-y-1 py-2.5 text-sm">
                <Link href={`/membres/${f.id}`} className="font-semibold hover:text-ccr-magenta">{f.name}</Link>
                {f.changes.map((c) => (
                  <span key={c.field} className="text-ccr-ink/65">
                    {c.label} : <s className="text-ccr-ink/65">{c.before}</s> <span className="font-semibold text-ccr-ink">{c.after}</span>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-ccr-ink/70">Toutes les fiches sont bien écrites.</p>
        )}
      </Card>
    </>
  );
}
