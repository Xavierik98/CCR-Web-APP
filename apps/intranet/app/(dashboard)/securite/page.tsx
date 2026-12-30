import { prisma } from "@ccr/database";
import { ConfirmButton } from "@/components/confirm-button";
import { PasskeySetup } from "@/components/passkey-setup";
import { Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { ensurePasskeyTable } from "@/lib/passkeys";
import { removePasskey } from "./actions";

export const dynamic = "force-dynamic";

const date = (d: Date | null) => (d ? d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Casablanca" }) : "jamais");

export default async function SecuritePage() {
  const user = await requireUser();
  await ensurePasskeyTable();
  const keys = await prisma.passkey.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Face ID et sécurité" subtitle="Connexion sans mot de passe sur vos appareils de confiance." />
      <Card className="mb-5">
        <p className="font-display text-lg font-bold">Activer sur cet appareil</p>
        <p className="mb-4 mt-1 text-sm text-ccr-ink/65">
          Face ID, Touch ID, l&rsquo;empreinte ou le code du téléphone remplacent le mot de passe. Votre visage et votre empreinte restent dans le téléphone : l&rsquo;intranet ne les reçoit jamais.
        </p>
        <PasskeySetup variant="button" />
      </Card>
      <Card>
        <p className="font-display text-lg font-bold">Appareils enregistrés</p>
        {keys.length ? (
          <ul className="mt-3 divide-y divide-ccr-ink/5">
            {keys.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-semibold">{k.deviceName ?? "Appareil"}</p>
                  <p className="text-xs text-ccr-ink/70">
                    Ajouté le {date(k.createdAt)} · dernière connexion : {date(k.lastUsedAt)}
                  </p>
                </div>
                <form action={removePasskey}>
                  <input type="hidden" name="id" value={k.id} />
                  <ConfirmButton message="Retirer Face ID de cet appareil ?" className="rounded-full border border-ccr-magenta/40 px-4 py-1.5 text-xs font-semibold text-ccr-magenta hover:bg-ccr-magenta/10">
                    Retirer
                  </ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-ccr-ink/70">Aucun appareil pour le moment.</p>
        )}
        <p className="mt-4 text-xs text-ccr-ink/70">Téléphone perdu ou changé : retirez-le ici. Le mot de passe reste toujours possible.</p>
      </Card>
    </div>
  );
}
