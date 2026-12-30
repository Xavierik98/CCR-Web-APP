import { prisma, type SubmissionStatus } from "@ccr/database";
import Link from "next/link";
import { Badge, Card, Notice, PageHeader, Table } from "@/components/ui";
import { requireAccess } from "@/lib/auth";
import { formatDate, fullName } from "@/lib/labels";
import { findDuplicates } from "@/lib/members";
import { siteOrigin } from "@/lib/tasks";
import QRCode from "qrcode";
import { SharePoster } from "@/components/share-poster";

const STATUS: Record<SubmissionStatus, { label: string; tone: "gold" | "blue" | "magenta" | "neutral" }> = {
  PENDING: { label: "À valider", tone: "gold" },
  MERGED: { label: "Fusionnée", tone: "blue" },
  CREATED: { label: "Nouveau membre", tone: "blue" },
  REJECTED: { label: "Rejetée", tone: "neutral" },
};

const TRAITE: Record<string, string> = {
  fusion: "La fiche a été fusionnée avec le membre existant.",
  cree: "Un nouveau membre a été créé à partir de la fiche.",
  rejet: "La fiche a été rejetée.",
  deja: "Cette fiche venait déjà d'être traitée.",
};

export default async function FichesPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string; traite?: string; suivi?: string }>;
}) {
  await requireAccess("fiches");
  const { vue, traite, suivi } = await searchParams;
  const historique = vue === "traitees";

  const fiches = await prisma.memberSubmission.findMany({
    where: historique ? { NOT: { status: "PENDING" } } : { status: "PENDING" },
    orderBy: historique ? { reviewedAt: "desc" } : { createdAt: "asc" },
    include: { member: { select: { id: true, firstName: true, lastName: true } } },
    take: 200,
  });
  const suggestions = historique
    ? []
    : await Promise.all(fiches.map(async (f) => (await findDuplicates(f, undefined, 1))[0] ?? null));

  const formUrl = `${await siteOrigin()}/ma-fiche`;
  const newcomerUrl = `${formUrl}?nouveau=1`;
  const qrOptions = { margin: 1, color: { dark: "#201C16", light: "#FFFFFF" } };
  const [qrSvg, qrPng, qrSvgNew, qrPngNew] = await Promise.all([
    QRCode.toString(formUrl, { ...qrOptions, type: "svg" }),
    QRCode.toDataURL(formUrl, { ...qrOptions, width: 1024 }),
    QRCode.toString(newcomerUrl, { ...qrOptions, type: "svg" }),
    QRCode.toDataURL(newcomerUrl, { ...qrOptions, width: 1024 }),
  ]);
  const tab = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-semibold ${active ? "bg-ccr-ink text-ccr-cream" : "text-ccr-ink/70 hover:text-ccr-ink"}`;

  return (
    <>
      <PageHeader
        title="Fiches à valider"
        subtitle="Les membres remplissent eux-mêmes leur fiche. Rien n'est enregistré avant votre validation."
      />
      {traite && Object.hasOwn(TRAITE, traite) ? (
        <Notice>
          {TRAITE[traite]}
          {suivi ? ` Son suivi est confié à ${suivi}.` : ""}
        </Notice>
      ) : null}

      <Card className="mb-6">
        <SharePoster
          title="Formulaire à partager"
          variants={[
            {
              key: "membres",
              label: "Membres",
              url: formUrl,
              svg: qrSvg,
              png: qrPng,
              file: "qr-ma-fiche-membres-ccr.png",
              message: "Bonjour, merci de remplir ou mettre à jour ta fiche membre CCR Casablanca :",
              help: "Pour les membres qui mettent à jour leur fiche. À scanner avec l'appareil photo du téléphone ou à envoyer par WhatsApp, sans connexion.",
            },
            {
              key: "nouveaux",
              label: "Nouveaux venus",
              url: newcomerUrl,
              svg: qrSvgNew,
              png: qrPngNew,
              file: "qr-bienvenue-nouveaux-ccr.png",
              message: "Bienvenue à CCR Casablanca ! Pour faire connaissance et rester en lien, remplis ta fiche (2 minutes) :",
              help: "À proposer en fin de rassemblement, pendant les 5 minutes d'entretien d'accueil : le membre qui reçoit le nouveau lui montre ce QR code (« Afficher en grand » sur son téléphone, ou l'image téléchargée). Le formulaire s'ouvre sur « Je suis nouveau / nouvelle » ; la fiche arrive ici marquée « Nouveau venu » et son suivi est attribué dès la validation.",
              big: "/ecran-presence?type=nouveau",
            },
          ]}
        />
      </Card>

      <div className="mb-4 flex gap-2">
        <Link href="/fiches" className={tab(!historique)}>À valider</Link>
        <Link href="/fiches?vue=traitees" className={tab(historique)}>Déjà traitées</Link>
      </div>

      {fiches.length === 0 ? (
        <Card>
          <p className="text-sm text-ccr-ink/70">
            {historique ? "Aucune fiche traitée pour l'instant." : "Aucune fiche en attente."}
          </p>
        </Card>
      ) : (
        <Table head={historique ? ["Fiche", "Envoyée le", "Décision", "Membre"] : ["Fiche", "Envoyée le", "Membre qui semble correspondre", ""]}>
          {fiches.map((f, i) => (
            <tr key={f.id}>
              <td className="px-4 py-3">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {fullName(f)}
                  {f.isNewcomer ? <Badge tone="orange">Nouveau venu</Badge> : null}
                  {f.photoUrl ? <Badge tone="sky">Photo</Badge> : null}
                </p>
                <p className="text-xs text-ccr-ink/70">{[f.phone, f.email].filter(Boolean).join(" · ")}</p>
                {f.howHeard ? <p className="text-xs text-ccr-ink/70">A connu la communauté : {f.howHeard}</p> : null}
              </td>
              <td className="px-4 py-3 text-ccr-ink/70">{formatDate(f.createdAt)}</td>
              {historique ? (
                <>
                  <td className="px-4 py-3">
                    <Badge tone={STATUS[f.status].tone}>{STATUS[f.status].label}</Badge>
                    {f.reviewedBy ? <p className="mt-1 text-xs text-ccr-ink/70">par {f.reviewedBy}</p> : null}
                  </td>
                  <td className="px-4 py-3">
                    {f.member ? (
                      <Link href={`/membres/${f.member.id}`} className="font-semibold hover:text-ccr-magenta">
                        {fullName(f.member)}
                      </Link>
                    ) : null}
                  </td>
                </>
              ) : (
                <>
                  <td className="px-4 py-3">
                    {suggestions[i] ? (
                      fullName(suggestions[i].member)
                    ) : (
                      <span className="text-ccr-ink/70">Aucun : nouvelle personne</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/fiches/${f.id}`} className="font-semibold text-ccr-magenta hover:underline">
                      Examiner &rarr;
                    </Link>
                  </td>
                </>
              )}
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
