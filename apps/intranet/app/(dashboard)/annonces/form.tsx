import { Button, Card, Field, Input, Textarea } from "@/components/ui";
import { MediaField } from "@/components/media-field";
import { supabaseEnv } from "@/lib/supabase";
import { saveAnnouncement } from "./actions";
import { TemplatePicker } from "./templates";

type Initial = { id: string; title: string; body: string; images: string[]; audioUrl: string | null; date: string; time: string; repeatWeekly: boolean } | null;

// Formulaire d'annonce : texte (mise en forme WhatsApp), jusqu'à 4 photos,
// jour et heure de publication, répétition hebdomadaire.
export function AnnouncementForm({ initial, modele, meetingUrl }: { initial: Initial; modele?: string; meetingUrl?: string | null }) {
  const env = supabaseEnv();
  return (
    <Card>
      <form id="annonce-form" action={saveAnnouncement} className="space-y-4">
        {initial ? <input type="hidden" name="id" value={initial.id} /> : <TemplatePicker initial={modele} meetingUrl={meetingUrl} />}
        <Field label="Titre (pour vous repérer)">
          <Input name="title" required maxLength={120} defaultValue={initial?.title} placeholder="Ex. Culte de dimanche, Banquet du 31" />
        </Field>
        <Field label="Texte de l'annonce" hint="Mise en forme WhatsApp : *gras*, _italique_. Les retours à la ligne sont conservés. Collez les liens (Zoom, YouTube…) tels quels : ils seront cliquables dans WhatsApp.">
          <Textarea name="body" required rows={7} maxLength={4000} defaultValue={initial?.body} placeholder={"*Culte de ce dimanche*\nRendez-vous à 10h30, 44 rue de Bazas.\nVenez avec un ami !"} />
        </Field>
        <div>
          <p className="text-sm font-semibold">Photos (facultatif, 4 au maximum)</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <MediaField key={i} name={`image${i + 1}`} kind="image" defaultValue={initial?.images[i] ?? null} supabaseUrl={env?.url ?? null} supabaseKey={env?.key ?? null} />
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold">Audio (facultatif) : prédication, message…</p>
          <div className="mt-2">
            <MediaField name="audioUrl" kind="audio" defaultValue={initial?.audioUrl ?? null} supabaseUrl={env?.url ?? null} supabaseKey={env?.key ?? null} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Jour de publication">
            <Input name="date" type="date" defaultValue={initial?.date} />
          </Field>
          <Field label="Heure (Casablanca)">
            <Input name="time" type="time" defaultValue={initial?.time ?? "09:00"} />
          </Field>
        </div>
        <label className="flex items-center gap-3 rounded-2xl bg-ccr-cream px-4 py-3 text-sm">
          <input type="checkbox" name="repeatWeekly" defaultChecked={initial?.repeatWeekly} className="h-5 w-5 accent-ccr-gold" />
          Répéter chaque semaine, le même jour à la même heure
        </label>
        <div className="flex flex-wrap gap-3">
          <Button type="submit">{initial ? "Enregistrer les modifications" : "Programmer l'annonce"}</Button>
          {initial ? null : (
            <button type="submit" name="maintenant" value="1" formNoValidate={false} className="rounded-full bg-gradient-to-r from-ccr-sky to-ccr-blue px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110">
              Publier maintenant sur WhatsApp
            </button>
          )}
        </div>
        <p className="text-xs text-ccr-ink/50">« Publier maintenant » ignore le jour et l&rsquo;heure : la page de publication s&rsquo;ouvre aussitôt.</p>
      </form>
    </Card>
  );
}
