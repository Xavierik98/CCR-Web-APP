// Pictogrammes des denrées, dessinés pour le site dans le même trait que ceux
// des départements.
const TRAITS: Record<string, React.ReactNode> = {
  Spaghetti: (
    <>
      <path d="M22 8v34M28 6v36M34 6v36M40 8v34" />
      <path d="M16 30h32v6a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill="currentColor" fillOpacity=".22" />
      <path d="M22 40v16M28 40v18M34 40v18M40 40v16" />
    </>
  ),
  "Tomate (concentré)": (
    <>
      <path d="M14 18v32c0 4 8 7 18 7s18-3 18-7V18" />
      <ellipse cx="32" cy="18" rx="18" ry="6" />
      <circle cx="32" cy="40" r="8" fill="currentColor" fillOpacity=".22" />
      <path d="M32 32v-3M28 31l4 2 4-2" />
    </>
  ),
  Semoule: (
    <>
      <path d="M10 34h44c0 12-9 20-22 20S10 46 10 34z" />
      <path d="M14 34c2-9 9-15 18-15s16 6 18 15" fill="currentColor" fillOpacity=".22" />
      <path d="M26 27h.1M32 24h.1M38 27h.1M30 30h.1M36 31h.1" strokeWidth="3.4" />
    </>
  ),
  Farine: (
    <>
      <path d="M18 14h28l4 10v28a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V24z" />
      <path d="M14 24h36M18 14l4-6h20l4 6" />
      <path d="M32 50V34M32 40c-5 0-7-3-7-7 5 0 7 3 7 7zM32 40c5 0 7-3 7-7-5 0-7 3-7 7z" fill="currentColor" fillOpacity=".22" />
    </>
  ),
  Sucre: (
    <>
      <path d="M12 38l12-6 12 6v12l-12 6-12-6z" fill="currentColor" fillOpacity=".22" />
      <path d="M12 38l12 6 12-6M24 44v12" />
      <path d="M28 18l12-6 12 6v12l-12 6-12-6zM28 18l12 6 12-6M40 24v12" />
    </>
  ),
  Huile: (
    <>
      <path d="M27 6h10v8l5 7c2 3 3 6 3 9v22a5 5 0 0 1-5 5H24a5 5 0 0 1-5-5V30c0-3 1-6 3-9l5-7z" />
      <path d="M27 14h10" />
      <path d="M32 30c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="currentColor" fillOpacity=".22" />
    </>
  ),
  Riz: (
    <>
      <path d="M10 32h44c0 13-9 22-22 22S10 45 10 32z" fill="currentColor" fillOpacity=".22" />
      <path d="M16 32c0-3 2-5 5-5 0-4 3-6 7-5 2-4 8-4 10 0 4-1 7 1 7 5 3 0 5 2 5 5" />
      <path d="M44 8L34 22M52 12L40 22" />
    </>
  ),
  Lait: (
    <>
      <path d="M20 22l6-10h14l4 10v32a3 3 0 0 1-3 3H23a3 3 0 0 1-3-3z" />
      <path d="M20 22h24M26 12V7h14v5" />
      <path d="M20 38c4-3 8 3 12 0s8 3 12 0v16a3 3 0 0 1-3 3H23a3 3 0 0 1-3-3z" fill="currentColor" fillOpacity=".22" />
    </>
  ),
};

export function FoodIcon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {TRAITS[name]}
    </svg>
  );
}
