import { prisma } from "@ccr/database";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, Button, Card, Field, Input, Notice, PageHeader, Textarea } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth";
import QRCode from "qrcode";
import { ShareLink } from "@/components/share-link";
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
  // Interface officielle de vérification du Gospel Culture Day.
  const verifyPage = "https://ccr-certification.vercel.app/verifier";
  const verifyQr = await QRCode.toString(verifyPage, { type: "svg", margin: 0, color: { dark: "#201C16", light: "#FFFFFF" } });
  const gcdMessage = [
    "*GOSPEL CULTURE DAY 2026*",
    "",
    "Shalom à tous les participants,",
    "",
    "Votre certificat est *authentique et vérifiable*. Pour le vérifier, ouvrez le lien ci-dessous et saisissez le numéro inscrit sous le QR code de votre certificat (il commence par GCD26), ou scannez simplement ce QR code.",
    "",
    "_JCCR · CCR Casablanca_",
  ].join("\n");
  const day = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <>
      <PageHeader title="Certificats" subtitle={`Créez les certificats d'un événement (Gospel Culture Day…), imprimez-les : chacun porte un code et un QR code que tout le monde peut vérifier sur ${SITE_URL.replace(/^https?:\/\//, "")}/certificats.`} />
      {cree ? <Notice>{cree} certificat(s) créé(s).</Notice> : null}
      {enregistre ? <Notice>Enregistré.</Notice> : null}
      {erreur === "champs" ? <Notice tone="magenta">Indiquez l&rsquo;événement, sa date et au moins un nom (un par ligne).</Notice> : null}

      <Card className="mb-6 overflow-hidden !p-0">
        <div className="h-1.5 bg-ccr-spectrum" />
        <div className="grid gap-6 p-5 md:grid-cols-[auto_1fr] md:p-6">
          {/* SVG produit côté serveur par la bibliothèque qrcode. */}
          <div className="mx-auto h-32 w-32 rounded-2xl border border-ccr-ink/10 bg-white p-2.5" dangerouslySetInnerHTML={{ __html: verifyQr }} />
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-ccr-gold-deep">Gospel Culture Day 2026</p>
            <h2 className="mt-1 font-display text-xl font-bold">Montrer aux certifiés qu&rsquo;ils peuvent vérifier</h2>
            <p className="mt-1 text-sm text-ccr-ink/70">
              Les certificats du Gospel Culture Day (numéros GCD26-XXXX-XXXX) se vérifient sur l&rsquo;interface officielle de certification. Le site de la communauté y renvoie par un bouton « Vérifier mon certificat ». Envoyez ce message dans le groupe des participants, ou affichez ce QR code.
            </p>
            <div className="mt-3 max-w-xl"><ShareLink url={verifyPage} message={gcdMessage} /></div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <Card>
          <h2 className="font-display text-lg font-bold">Nouveaux certificats</h2>
          <form action={issueCertificates} className="mt-4 space-y-3">
            <Field label="Événement"><Input name="eventName" required placeholder="Ex. Baptêmes 2027, Formation des ouvriers" /></Field>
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
            <Card><p className="text-sm text-ccr-ink/70">Aucun certificat pour l&rsquo;instant.</p></Card>
          ) : (
            events.map((k) => {
              const list = certs.filter((c) => `${c.eventName}|${c.eventDate.toISOString().slice(0, 10)}` === k);
              const first = list[0]!;
              return (
                <Card key={k}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h2 className="font-display text-lg font-bold">{first.eventName}</h2>
                      <p className="text-xs text-ccr-ink/70">{day(first.eventDate)} · {list.length} certificat(s)</p>
                    </div>
                    <Link href={`/certificats/lot?evenement=${encodeURIComponent(first.eventName)}&date=${first.eventDate.toISOString().slice(0, 10)}`} className="rounded-full bg-ccr-ink px-4 py-2 text-sm font-semibold text-ccr-cream hover:bg-ccr-ink/85">
                      Imprimer tout
                    </Link>
                  </div>
                  <ul className="mt-3 divide-y divide-ccr-ink/5">
                    {list.map((c) => (
                      <li key={c.id} className="flex flex-wrap items-center gap-2 py-2">
                        <span className="min-w-0 flex-1 text-sm font-semibold">{c.recipientName}</span>
                        <span className="font-mono text-xs text-ccr-ink/70">{c.code}</span>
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
