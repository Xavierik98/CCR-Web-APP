import { prisma } from "@ccr/database";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, Button, Card, Field, Input, Notice, PageHeader, Textarea } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth";
import { SITE_URL } from "@/lib/certificates";
import { issueCertificates, toggleRevoked } from "./actions";

export const dynamic = "force-dynamic";

// Certificats vérifiables : créés et imprimés ici, vérifiés par tous sur le
// site public (code ou QR code).
export default async function CertificatsPage({ searchParams }: { searchParams: Promise<{ cree?: string; erreur?: string; enregistre?: string }> }) {
  const user = await requireUser();
  if (!canEdit(user.role, "actualites")) redirect("/tableau-de-bord?erreur=role");
  const { cree, erreur, enregistre } = await searchParams;
  const certs = await prisma.certificate.findMany({ orderBy: [{ eventDate: "desc" }, { recipientName: "asc" }] });
  const events = [...new Map(certs.map((c) => [`${c.eventName}|${c.eventDate.toISOString().slice(0, 10)}`, c])).keys()];
  const day = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <>
      <PageHeader title="Certificats" subtitle={`Créez les certificats d'un événement (Gospel Culture Day…), imprimez-les : chacun porte un code et un QR code que tout le monde peut vérifier sur ${SITE_URL.replace(/^https?:\/\//, "")}/certificats.`} />
      {cree ? <Notice>{cree} certificat(s) créé(s).</Notice> : null}
      {enregistre ? <Notice>Enregistré.</Notice> : null}
      {erreur === "champs" ? <Notice tone="magenta">Indiquez l&rsquo;événement, sa date et au moins un nom (un par ligne).</Notice> : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <Card>
          <h2 className="font-display text-lg font-bold">Nouveaux certificats</h2>
          <form action={issueCertificates} className="mt-4 space-y-3">
            <Field label="Événement"><Input name="eventName" required defaultValue="Gospel Culture Day" /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Date"><Input name="eventDate" type="date" required /></Field>
              <Field label="Mention"><Input name="mention" defaultValue="Participation" placeholder="Participation, Organisation, Prestation…" /></Field>
            </div>
            <Field label="Noms (un par ligne)" hint="Prénom et NOM, comme ils doivent apparaître sur le certificat.">
              <Textarea name="names" rows={8} required placeholder={"Grâce MBEMBA\nJonathan KONAN"} />
            </Field>
            <Button type="submit">Créer les certificats</Button>
          </form>
        </Card>

        <div className="space-y-6">
          {events.length === 0 ? (
            <Card><p className="text-sm text-ccr-ink/55">Aucun certificat pour l&rsquo;instant.</p></Card>
          ) : (
            events.map((k) => {
              const list = certs.filter((c) => `${c.eventName}|${c.eventDate.toISOString().slice(0, 10)}` === k);
              const first = list[0]!;
              return (
                <Card key={k}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h2 className="font-display text-lg font-bold">{first.eventName}</h2>
                      <p className="text-xs text-ccr-ink/55">{day(first.eventDate)} · {list.length} certificat(s)</p>
                    </div>
                    <Link href={`/certificats/lot?evenement=${encodeURIComponent(first.eventName)}&date=${first.eventDate.toISOString().slice(0, 10)}`} className="rounded-full bg-ccr-ink px-4 py-2 text-sm font-semibold text-ccr-cream hover:bg-ccr-ink/85">
                      Imprimer tout
                    </Link>
                  </div>
                  <ul className="mt-3 divide-y divide-ccr-ink/5">
                    {list.map((c) => (
                      <li key={c.id} className="flex flex-wrap items-center gap-2 py-2">
                        <span className="min-w-0 flex-1 text-sm font-semibold">{c.recipientName}</span>
                        <span className="font-mono text-xs text-ccr-ink/55">{c.code}</span>
                        {c.revokedAt ? <Badge tone="magenta">Annulé</Badge> : <Badge tone="sky">Valide</Badge>}
                        <Link href={`/certificats/${c.id}`} className="text-xs font-semibold text-ccr-blue hover:underline">Voir</Link>
                        <form action={toggleRevoked}>
                          <input type="hidden" name="id" value={c.id} />
                          <button type="submit" className="text-xs font-semibold text-ccr-magenta hover:underline">{c.revokedAt ? "Rétablir" : "Annuler"}</button>
                        </form>
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}
