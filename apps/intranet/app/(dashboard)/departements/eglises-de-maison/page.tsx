import { prisma } from "@ccr/database";
import { QuartierField } from "@ccr/ui/src/quartier-field";
import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { Badge, Button, Card, Input, Notice, PageHeader, Select, fieldClass } from "@/components/ui";
import { canEdit, requireAccess } from "@/lib/auth";
import { fullName } from "@/lib/labels";
import { deleteHouseChurch, saveHouseChurch } from "./actions";

const norm = (s: string | null) => (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");

// Rassemblements de maison : une par quartier, avec son responsable et les membres
// qui habitent ce quartier (d'après leur fiche).
export default async function EglisesDeMaisonPage({ searchParams }: { searchParams: Promise<{ enregistre?: string; erreur?: string }> }) {
  const user = await requireAccess("departements");
  const editable = canEdit(user.role, "departements");
  const sp = await searchParams;
  const [churches, members] = await Promise.all([
    prisma.houseChurch.findMany({ orderBy: { neighborhood: "asc" }, include: { leader: true } }),
    prisma.member.findMany({ where: { membershipStatus: "ACTIVE" }, orderBy: { firstName: "asc" }, select: { id: true, firstName: true, lastName: true, title: true, neighborhood: true, phone: true } }),
  ]);
  const options = members.map((m) => [m.id, fullName(m)] as [string, string]);

  return (
    <>
      <PageHeader title="Rassemblements de maison" subtitle="Un rassemblement de maison par quartier, avec son responsable." back={{ href: "/departements", label: "Départements et groupes" }} />
      {sp.enregistre ? <Notice>Rassemblement de maison enregistré.</Notice> : null}
      {sp.erreur ? <Notice tone="magenta">Choisissez le quartier.</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {churches.map((c) => {
          const habitants = members.filter((m) => norm(m.neighborhood) === norm(c.neighborhood));
          return (
            <Card key={c.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold">{c.neighborhood}</h2>
                  <p className="text-sm text-ccr-ink/70">
                    {c.leader ? <>Responsable : <Link href={`/membres/${c.leader.id}`} className="font-semibold text-ccr-ink hover:text-ccr-magenta">{fullName(c.leader)}</Link></> : "Responsable à désigner"}
                    {c.leader?.phone ? `, ${c.leader.phone}` : ""}
                  </p>
                  {c.meetingInfo ? <p className="text-sm text-ccr-ink/70">{c.meetingInfo}</p> : null}
                </div>
                {c.toVerify ? <Badge tone="gold">À vérifier</Badge> : null}
              </div>
              <p className="mt-2 text-xs text-ccr-ink/70">{habitants.length} membre(s) habitent {c.neighborhood} d&rsquo;après leur fiche.</p>
              {habitants.length ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {habitants.slice(0, 30).map((m) => (
                    <Link key={m.id} href={`/membres/${m.id}`} className="rounded-full bg-ccr-cream px-2.5 py-0.5 text-xs hover:bg-ccr-gold/20">{fullName(m)}</Link>
                  ))}
                </div>
              ) : null}
              {editable ? (
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-semibold text-ccr-blue">Modifier</summary>
                  <form action={saveHouseChurch} className="mt-3 space-y-3">
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="neighborhood" value={c.neighborhood} />
                    <Select aria-label="Responsable" name="leaderId" defaultValue={c.leaderId ?? ""} empty="Responsable à désigner" options={options} className="mt-0" />
                    <Input aria-label="Jour, heure, lieu de la réunion" name="meetingInfo" defaultValue={c.meetingInfo ?? ""} placeholder="Jour, heure, lieu de la réunion" className="mt-0" />
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="toVerify" defaultChecked={c.toVerify} className="h-4 w-4 accent-ccr-gold" /> À vérifier
                    </label>
                    <div className="flex items-center gap-4">
                      <Button type="submit" variant="secondary">Enregistrer</Button>
                      <ConfirmButton message={`Supprimer le rassemblement de maison de ${c.neighborhood} ?`} formAction={deleteHouseChurch} className="text-xs font-semibold text-ccr-magenta hover:underline">
                        Supprimer
                      </ConfirmButton>
                    </div>
                  </form>
                </details>
              ) : null}
            </Card>
          );
        })}
      </div>

      {editable ? (
        <Card className="mt-6 max-w-xl">
          <h2 className="font-display text-lg font-bold">Ajouter un rassemblement de maison</h2>
          <form action={saveHouseChurch} className="mt-3 space-y-3">
            <QuartierField className={fieldClass} required />
            <Select aria-label="Responsable" name="leaderId" empty="Responsable à désigner" options={options} className="mt-0" />
            <Input aria-label="Jour, heure, lieu de la réunion" name="meetingInfo" placeholder="Jour, heure, lieu de la réunion" className="mt-0" />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="toVerify" className="h-4 w-4 accent-ccr-gold" /> À vérifier
            </label>
            <Button type="submit">Ajouter</Button>
          </form>
        </Card>
      ) : null}
    </>
  );
}
