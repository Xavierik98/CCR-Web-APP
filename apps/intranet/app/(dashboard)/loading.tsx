// Affiché pendant le chargement d'une page de l'intranet (le menu reste visible).
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
      <span aria-hidden="true" className="h-10 w-10 animate-spin rounded-full border-[3px] border-ccr-gold/30 border-t-ccr-gold" />
      <p className="text-sm font-semibold text-ccr-ink/60">Chargement…</p>
    </div>
  );
}
