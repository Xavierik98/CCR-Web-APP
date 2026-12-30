import { toggleTask } from "@/app/(dashboard)/taches/actions";
import { Notice } from "./ui";

// Confirmation après « C'est fait », avec la possibilité de revenir en arrière.
export function TaskNotice({ done, reopened, back }: { done?: string; reopened?: string; back: string }) {
  if (reopened) return <Notice>Tâche rouverte : elle est de nouveau dans la liste à faire.</Notice>;
  if (!done) return null;
  return (
    <Notice>
      <form action={toggleTask} className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>Bravo, c&rsquo;est noté : tâche terminée.</span>
        <input type="hidden" name="id" value={done} />
        <input type="hidden" name="etat" value="ouvrir" />
        <input type="hidden" name="retour" value={back} />
        <button type="submit" className="font-semibold underline">Annuler</button>
      </form>
    </Notice>
  );
}
