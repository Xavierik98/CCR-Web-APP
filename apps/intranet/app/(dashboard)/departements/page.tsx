import { prisma } from "@ccr/database";
import Link from "next/link";
import { Button, ButtonLink, Card, Input, PageHeader } from "@/components/ui";
import { canEdit, canView, requireAccess } from "@/lib/auth";
import { fullName } from "@/lib/labels";
import { saveDepartment, saveGroup } from "./actions";

const NOUVEAU_DEPUIS_JOURS = 90;
const CHERCHE = "Cherche un département";

// Départements (où l'on sert), groupes de suivi, et nouveaux à orienter.
export default async function DepartementsPage() {
  const user = await requireAccess("departements");
  const editable = canEdit(user.role, "departements");
  const since = new Date(Date.now() - NOUVEAU_DEPUIS_JOURS * 86400000);
  const [departments, groups, nouveaux, fichesEnAttente] = await Promise.all([
    prisma.department.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { memberships: true } },
        memberships: { where: { role: { startsWith: "Responsable" } }, include: { member: true }, take: 2 },
      },
    }),
    prisma.group.findMany({
      orderBy: { name: "asc" },
      include: { leader: true, _count: { select: { members: true } } },
    }),
    prisma.member.findMany({
      where: {
        membershipStatus: "ACTIVE",
        memberships: { none: {} },
        // Nouveau : fiche « Ma fiche » transformée en membre récemment.
        OR: [{ submissions: { some: { status: "CREATED", createdAt: { gte: since } } } }, { notes: { contains: CHERCHE } }],
      },
      orderBy: { createdAt: "desc" },
      select: { id: true, firstName: true, lastName: true, createdAt: true, notes: true },
    }),
    canView(user.role, "fiches")
      ? prisma.memberSubmission.count({ where: { status: "PENDING", message: { contains: CHERCHE } } })
      : 0,
  ]);

  return (
    <>
      <PageHeader title="Départements et groupes" action={<ButtonLink href="/departements/eglises-de-maison" variant="secondary">Églises de maison</ButtonLink>} />

      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-bold">À orienter</h2>
          <p className="text-sm text-ccr-ink/55">
            Nouveaux arrivés par « Ma fiche » (moins de {NOUVEAU_DEPUIS_JOURS} jours) ou personnes qui cherchent un département, sans département pour l&rsquo;instant.
          </p>
        </div>
        {nouveaux.length || fichesEnAttente ? (
          <Card>
            {fichesEnAttente ? (
              <p className="mb-3 text-sm">
                <Link href="/fiches" className="font-semibold text-ccr-magenta hover:underline">
                  {fichesEnAttente} fiche(s) en attente
                </Link>{" "}
                de personnes qui cherchent un département.
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {nouveaux.map((m) => (
                <Link
                  key={m.id}
                  href={`/membres/${m.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-ccr-ink/10 bg-white px-3 py-1.5 text-sm font-semibold hover:border-ccr-magenta hover:text-ccr-magenta"
                >
                  {fullName(m)}
                  {m.notes?.includes(CHERCHE) ? <span className="rounded-full bg-ccr-gold/20 px-2 text-[10px] font-semibold uppercase tracking-wide text-ccr-ink/70">cherche</span> : null}
                </Link>
              ))}
            </div>
          </Card>
        ) : (
          <p className="rounded-2xl border border-dashed border-ccr-ink/15 px-4 py-3 text-sm text-ccr-ink/55">Personne à orienter pour le moment.</p>
        )}
      </section>

      <div className="grid gap-8 xl:grid-cols-2">
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">Départements</h2>
          <ul className="overflow-hidden rounded-2xl border border-ccr-ink/10 bg-white">
            {departments.map((d, i) => (
              <li key={d.id} className={i ? "border-t border-ccr-ink/5" : ""}>
                <Link href={`/departements/${d.id}`} className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-ccr-gold/5">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold group-hover:text-ccr-magenta">{d.name}</span>
                    <span className="block truncate text-xs text-ccr-ink/55">
                      {d.memberships.length ? d.memberships.map((m) => fullName(m.member)).join(", ") : "Responsable à désigner"}
                    </span>
                  </span>
                  <span className="text-sm text-ccr-ink/60">{d._count.memberships}</span>
                  <span aria-hidden="true" className="text-lg text-ccr-ink/30">&rsaquo;</span>
                </Link>
              </li>
            ))}
          </ul>
          {editable ? (
            <Card className="mt-4">
              <form action={saveDepartment} className="flex flex-wrap gap-3">
                <Input name="name" placeholder="Nom du nouveau département" required className="mt-0 flex-1" />
                <Button type="submit">Ajouter</Button>
              </form>
            </Card>
          ) : null}
        </section>

        <section>
          <h2 className="mb-3 font-display text-xl font-bold">Groupes de suivi</h2>
          <ul className="overflow-hidden rounded-2xl border border-ccr-ink/10 bg-white">
            {groups.map((g, i) => (
              <li key={g.id} className={i ? "border-t border-ccr-ink/5" : ""}>
                <Link href={`/departements/groupes/${g.id}`} className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-ccr-gold/5">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold group-hover:text-ccr-magenta">{g.name}</span>
                    <span className="block truncate text-xs text-ccr-ink/55">{g.leader ? fullName(g.leader) : "Responsable à désigner"}</span>
                  </span>
                  <span className="text-sm text-ccr-ink/60">{g._count.members}</span>
                  <span aria-hidden="true" className="text-lg text-ccr-ink/30">&rsaquo;</span>
                </Link>
              </li>
            ))}
          </ul>
          {editable ? (
            <Card className="mt-4">
              <form action={saveGroup} className="flex flex-wrap gap-3">
                <Input name="name" placeholder="Nom du nouveau groupe" required className="mt-0 flex-1" />
                <Button type="submit">Ajouter</Button>
              </form>
            </Card>
          ) : null}
        </section>
      </div>
    </>
  );
}
