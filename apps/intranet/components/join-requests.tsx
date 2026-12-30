import type { ReactNode } from "react";
import { answerJoinRequest } from "@/app/(dashboard)/departements/actions";
import { waLink } from "@/lib/whatsapp";
import { Button, Card, Notice } from "./ui";
import { WA_BUTTON, WhatsAppGlyph } from "./whatsapp-glyph";

export type JoinRequest = { id: string; firstName: string; lastName: string; phone: string; message: string; department: string | null; createdAt: Date; departmentId: string };

export function JoinNotice({ result }: { result?: string }) {
  if (result === "ajoute") return <Notice>C&rsquo;est fait : la personne est dans l&rsquo;équipe.</Notice>;
  if (result === "fiche") return <Notice>Personne nouvelle : sa fiche est partie en validation, avec votre département déjà choisi.</Notice>;
  if (result === "traite") return <Notice>Demande rangée.</Notice>;
  if (result === "deja") return <Notice tone="magenta">Cette demande a déjà été traitée.</Notice>;
  return null;
}

// Demandes du site « Rejoindre ce département », chez le responsable : sur la
// page du département et sur son tableau de bord.
export function JoinRequests({ requests, back, note, several = false }: { requests: JoinRequest[]; back: string; note?: ReactNode; several?: boolean }) {
  return (
    <Card className={requests.length ? "border-ccr-gold/60" : ""}>
      <div id="demandes" className="flex scroll-mt-24 flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-bold">Ils veulent rejoindre l&rsquo;équipe{requests.length ? ` (${requests.length})` : ""}</h2>
        <p className="text-xs text-ccr-ink/70">Demandes envoyées depuis le site</p>
      </div>
      {requests.length ? (
        <ul className="mt-3 divide-y divide-ccr-ink/10">
          {requests.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-0 flex-1 basis-56">
                <span className="block font-semibold">{m.firstName} {m.lastName}</span>
                <span className="block text-xs text-ccr-ink/70">
                  {several ? `${m.department}, ` : ""}{m.phone}, le {m.createdAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Africa/Casablanca" })}
                </span>
                <span className="mt-1 block whitespace-pre-line break-words text-sm text-ccr-ink/85">{m.message}</span>
              </span>
              <a
                href={waLink(m.phone, `Bonjour ${m.firstName}, merci pour votre demande ! Je vous écris pour le département ${m.department} de CCR Famille. Quand êtes-vous disponible pour en parler ?`)}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold ${WA_BUTTON}`}
              >
                <WhatsAppGlyph className="h-4 w-4" /> Répondre
              </a>
              <div className="flex flex-wrap items-center gap-2">
                {(["equipe", "traite"] as const).map((choix) => (
                  <form key={choix} action={answerJoinRequest}>
                    <input type="hidden" name="departmentId" value={m.departmentId} />
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="retour" value={back} />
                    <input type="hidden" name="choix" value={choix} />
                    <Button type="submit" variant={choix === "equipe" ? "primary" : "secondary"} className="px-4">{choix === "equipe" ? "Ajouter à l\u2019équipe" : "Ranger"}</Button>
                  </form>
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-ccr-ink/70">Aucune demande en attente.</p>
      )}
      {note ? <p className="mt-3 border-t border-ccr-ink/10 pt-3 text-xs text-ccr-ink/70">{note}</p> : null}
    </Card>
  );
}
