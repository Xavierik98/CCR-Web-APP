import { prisma } from "@ccr/database";
import Link from "next/link";
import { Button, ButtonLink, Card, Input, PageHeader } from "@/components/ui";
import { canEdit, canView, requireAccess } from "@/lib/auth";
import { fullName } from "@/lib/labels";
import { visibleDepartmentIds } from "@/lib/department-programme";
import { LEAD_ROLE } from "@/lib/posts";
import { saveDepartment, saveGroup } from "./actions";

const NOUVEAU_DEPUIS_JOURS = 90;
const CHERCHE = "Cherche un département";

// « Souhaite servir : Louange (Glad), Social. » noté par Ma fiche.
function wishesOf(text: string | null) {
  const m = text?.match(/Souhaite servir : ([^\n]+?)\./);
  return m ? m[1] : null;
}

// Départements (où l'on sert), groupes de suivi, et nouveaux à orienter.
export default async function DepartementsPage() {
  const user = await requireAccess("departements");
  const editable = canEdit(user.role, "departements");
  const visible = await visibleDepartmentIds(user);
  const all = visible === "all";
  const since = new Date(Date.now() - NOUVEAU_DEPUIS_JOURS * 86400000);
  const [departments, groups, nouveaux, fichesEnAttente] = await Promise.all([
    prisma.department.findMany({
      where: all ? {} : { id: { in: visible } },
      orderBy: { name: "asc" },
      include: {
        _count: { select: { memberships: true } },
        memberships: { where: LEAD_ROLE, include: { member: true }, take: 2 },
      },
    }),
    prisma.group.findMany({
      where: all ? {} : { id: "__aucun__" },
      orderBy: { name: "asc" },
      include: { leader: true, _count: { select: { members: true } } },
    }),
    prisma.member.findMany({
      where: {
        ...(all ? {} : { id: "__aucun__" }),
        membershipStatus: "ACTIVE",
        memberships: { none: {} },
        // Nouveau : fiche « Ma fiche » transformée en membre récemment.
        OR: [{ submissions: { some: { status: "CREATED", createdAt: { gte: since } } } }, { notes: { contains: CHERCHE } }],
      },
      orderBy: { createdAt: "desc" },
      select: { id: true, firstName: true, lastName: true, createdAt: true, notes: true },
    }),
    all && canView(user.role, "fiches")
      ? prisma.memberSubmission.findMany({
          where: { status: "PENDING", message: { contains: CHERCHE } },
          select: { id: true, firstName: true, lastName: true, message: true },
          orderBy: { createdAt: "desc" },
        })
      : [],
  ]);

  return (
    <>
      <PageHeader
        title={all ? "Départements et groupes" : departments.length > 1 ? "Mes départements" : "Mon département"}
        action={all ? <ButtonLink href="/departements/eglises-de-maison" variant="secondary">Rassemblements de maison</ButtonLink> : undefined}
      />
      {!all && departments.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ccr-ink/15 px-4 py-3 text-sm text-ccr-ink/70">
          Votre compte n&rsquo;est rattaché à aucun département. Demandez au super administrateur de relier votre compte à votre fiche membre.
        </p>
      ) : null}

      {all ? (
      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold">À orienter</h2>
          <p className="text-sm text-ccr-ink/70">
            Nouveaux arrivés par « Ma fiche » (moins de {NOUVEAU_DEPUIS_JOURS} jours) ou personnes qui cherchent un département, sans département pour l&rsquo;instant.
          </p>
        </div>
        {nouveaux.length || fichesEnAttente.length ? (
          <Card>
            <ul className="divide-y divide-ccr-ink/5">
              {fichesEnAttente.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-2 py-2.5">
                  <Link href={`/fiches/${f.id}`} className="font-semibold hover:text-ccr-magenta">{f.firstName} {f.lastName}</Link>
                  <span className="rounded-full bg-ccr-magenta/10 px-2 py-0.5 text-[11px] font-semibold text-ccr-magenta">Veut servir</span>
                  <span className="rounded-full bg-ccr-ink/5 px-2 py-0.5 text-[11px] text-ccr-ink/70">fiche à valider</span>
                  {wishesOf(f.message) ? <span className="text-xs text-ccr-ink/70">Intéressé(e) par : {wishesOf(f.message)}</span> : null}
                </li>
              ))}
              {nouveaux.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-2 py-2.5">
                  <Link href={`/membres/${m.id}`} className="font-semibold hover:text-ccr-magenta">{fullName(m)}</Link>
                  {m.notes?.includes(CHERCHE) ? (
                    <span className="rounded-full bg-ccr-magenta/10 px-2 py-0.5 text-[11px] font-semibold text-ccr-magenta">Veut servir</span>
                  ) : (
                    <span className="rounded-full bg-ccr-gold/20 px-2 py-0.5 text-[11px] font-semibold text-ccr-ink/70">Nouveau</span>
                  )}
                  {wishesOf(m.notes) ? <span className="text-xs text-ccr-ink/70">Intéressé(e) par : {wishesOf(m.notes)}</span> : null}
                </li>
              ))}
            </ul>
          </Card>
        ) : (
          <p className="rounded-2xl border border-dashed border-ccr-ink/15 px-4 py-3 text-sm text-ccr-ink/70">Personne à orienter pour le moment.</p>
        )}
      </section>
      ) : null}

      <div className={`grid gap-8 ${all ? "xl:grid-cols-2" : ""}`}>
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">Départements</h2>
          <ul className="overflow-hidden rounded-2xl border border-ccr-ink/10 bg-white">
            {departments.map((d, i) => (
              <li key={d.id} className={i ? "border-t border-ccr-ink/5" : ""}>
                <Link href={`/departements/${d.id}`} className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-ccr-gold/5">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold group-hover:text-ccr-magenta">{d.name}</span>
                    <span className="block truncate text-xs text-ccr-ink/70">
                      {d.memberships.length ? d.memberships.map((m) => fullName(m.member)).join(", ") : "Responsable à désigner"}
                    </span>
                  </span>
                  <span className="text-sm text-ccr-ink/70">{d._count.memberships}</span>
                  <span aria-hidden="true" className="text-lg text-ccr-ink/65">&rsaquo;</span>
                </Link>
              </li>
            ))}
          </ul>
          {editable ? (
            <Card className="mt-4">
              <form action={saveDepartment} className="flex flex-wrap gap-3">
                <Input aria-label="Nom du nouveau département" name="name" placeholder="Nom du nouveau département" required className="mt-0 flex-1" />
                <Button type="submit">Ajouter</Button>
              </form>
            </Card>
          ) : null}
        </section>

        {all ? (
        <section>
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold">Groupes de suivi</h2>
            <Link href="/suivi" className="text-sm font-semibold text-ccr-magenta hover:underline">Avancement du suivi</Link>
          </div>
          <ul className="overflow-hidden rounded-2xl border border-ccr-ink/10 bg-white">
            {groups.map((g, i) => (
              <li key={g.id} className={i ? "border-t border-ccr-ink/5" : ""}>
                <Link href={`/departements/groupes/${g.id}`} className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-ccr-gold/5">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold group-hover:text-ccr-magenta">{g.name}</span>
                    <span className="block truncate text-xs text-ccr-ink/70">{g.leader ? fullName(g.leader) : "Responsable à désigner"}</span>
                  </span>
                  <span className="text-sm text-ccr-ink/70">{g._count.members}</span>
                  <span aria-hidden="true" className="text-lg text-ccr-ink/65">&rsaquo;</span>
                </Link>
              </li>
            ))}
          </ul>
          {editable ? (
            <Card className="mt-4">
              <form action={saveGroup} className="flex flex-wrap gap-3">
                <Input aria-label="Nom du nouveau groupe" name="name" placeholder="Nom du nouveau groupe" required className="mt-0 flex-1" />
                <Button type="submit">Ajouter</Button>
              </form>
            </Card>
          ) : null}
        </section>
        ) : null}
      </div>
    </>
  );
}
