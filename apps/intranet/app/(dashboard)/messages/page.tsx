import { prisma } from "@ccr/database";
import Link from "next/link";
import { Badge, Button, Card, Notice, PageHeader, Select } from "@/components/ui";
import { canEdit, requireAccess } from "@/lib/auth";
import { waLink } from "@/lib/whatsapp";
import { fullName } from "@/lib/labels";
import { reachable, siteContact } from "@/lib/site-contact";
import { saveSiteContact, toggleMessage } from "./actions";

const when = (d: Date) => d.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Casablanca" });

// Boîte de réception des formulaires du site (Contact, Ma communauté a un besoin).
export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ vue?: string; contact?: string }> }) {
  const user = await requireAccess("messages");
  const editable = canEdit(user.role, "messages");
  const { vue, contact } = await searchParams;
  const traites = vue === "traites";
  const [messages, pending] = await Promise.all([
    prisma.contactMessage.findMany({ where: { status: traites ? "DONE" : "NEW" }, orderBy: { createdAt: traites ? "desc" : "asc" }, take: 200 }),
    prisma.contactMessage.count({ where: { status: "NEW" } }),
  ]);
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const [current, reachables] = isSuperAdmin
    ? await Promise.all([
        siteContact(),
        prisma.member.findMany({ where: { phone: { not: null }, membershipStatus: "ACTIVE", NOT: { category: "CHILD" } }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], select: { id: true, firstName: true, lastName: true, title: true, phone: true } }),
      ])
    : [null, []];
  const tab = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-semibold ${active ? "bg-ccr-ink text-ccr-cream" : "text-ccr-ink/70 hover:text-ccr-ink"}`;

  return (
    <>
      <PageHeader title="Messages du site" subtitle="Formulaires Contact et « Ma communauté a un besoin » envoyés depuis le site public." />
      {contact === "ok" ? <Notice>Contact WhatsApp du site enregistré.</Notice> : contact === "invalide" ? <Notice tone="magenta">Cette personne n&rsquo;a pas de numéro valide sur sa fiche.</Notice> : null}
      {isSuperAdmin ? (
        <Card className="mb-6">
          <h2 className="font-display text-lg font-bold">Boutons WhatsApp du site</h2>
          <p className="mt-1 text-sm text-ccr-ink/70">
            {current ? (
              <>Les visiteurs écrivent à <span className="font-semibold text-ccr-ink">{fullName(current.member)}</span>. Le numéro vient de sa fiche et n&rsquo;apparaît sur aucune page du site.</>
            ) : (
              <>Aucune personne trouvée : les boutons mènent à la page Contact. Choisissez qui reçoit les messages.</>
            )}
          </p>
          <form action={saveSiteContact} className="mt-3 flex flex-wrap items-center gap-2">
            <Select aria-label="Personne qui reçoit les messages WhatsApp" name="memberId" required defaultValue={current?.member.id ?? ""} empty="Choisir une personne…" options={reachables.filter((m) => reachable(m.phone)).map((m) => [m.id, fullName(m)] as [string, string])} className="mt-0 min-w-0 flex-1 basis-56 sm:max-w-sm" />
            <Button type="submit">Enregistrer</Button>
            <a href="/api/whatsapp?texte=Test%20depuis%20l%27intranet" target="_blank" rel="noreferrer" className="px-2 text-sm font-semibold text-ccr-blue hover:underline">Tester</a>
          </form>
        </Card>
      ) : null}
      <div className="mb-4 flex gap-2">
        <Link href="/messages" className={tab(!traites)}>À traiter ({pending})</Link>
        <Link href="/messages?vue=traites" className={tab(traites)}>Traités</Link>
      </div>
      {messages.length === 0 ? (
        <Card>
          <p className="text-sm text-ccr-ink/70">{traites ? "Aucun message traité." : "Aucun nouveau message."}</p>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {messages.map((m) => (
            <Card key={m.id} className={m.status === "NEW" ? "border-ccr-gold/50" : ""}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-display text-lg font-bold">
                    {m.lastName} {m.firstName}
                  </p>
                  <p className="text-xs text-ccr-ink/70">Reçu le {when(m.createdAt)}</p>
                </div>
                <Badge tone={m.kind === "BESOIN" ? "magenta" : "blue"}>{m.kind === "BESOIN" ? "La communauté a un besoin" : "Contact"}</Badge>
              </div>
              {m.subject || m.department ? (
                <p className="mt-2 text-sm font-semibold">{[m.subject, m.department].filter(Boolean).join(", ")}</p>
              ) : null}
              <p className="mt-2 whitespace-pre-line rounded-xl bg-ccr-cream p-3 text-sm text-ccr-ink/85">{m.message}</p>
              <p className="mt-2 text-sm text-ccr-ink/70">
                {m.phone} <span className="text-ccr-ink/65">/</span> {m.email}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-ccr-ink/10 pt-3 text-sm font-semibold">
                <a href={waLink(m.phone, `Bonjour ${m.firstName}, merci pour votre message sur le site de CCR Famille.`)} target="_blank" rel="noreferrer" className="text-ccr-blue hover:underline">
                  Répondre sur WhatsApp
                </a>
                {m.email ? (
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent("Votre message à CCR Famille")}`} className="text-ccr-blue hover:underline">
                    Répondre par e-mail
                  </a>
                ) : null}
                {editable ? (
                  <form action={toggleMessage} className="ml-auto">
                  <input type="hidden" name="etat" value={m.status === "NEW" ? "faite" : "ouvrir"} />
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="retour" value={traites ? "/messages?vue=traites" : "/messages"} />
                    <button type="submit" className="rounded-full border border-ccr-ink/15 px-3 py-1 text-xs hover:border-ccr-ink">
                      {m.status === "NEW" ? "Marquer comme traité" : "Remettre à traiter"}
                    </button>
                  </form>
                ) : null}
              </div>
              {m.handledAt ? <p className="mt-2 text-xs text-ccr-ink/65">Traité le {when(m.handledAt)}{m.handledBy ? ` par ${m.handledBy}` : ""}</p> : null}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
