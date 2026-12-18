import Link from "next/link";

// Onglets de la trésorerie.
export function CollecteTabs({ current }: { current: "engagements" | "offrandes" | "depenses" | "bilan" }) {
  const tabs = [
    { key: "engagements", href: "/collecte", label: "Campagnes et engagements" },
    { key: "offrandes", href: "/collecte/offrandes", label: "Offrandes des rassemblements" },
    { key: "depenses", href: "/collecte/depenses", label: "Dépenses" },
    { key: "bilan", href: "/collecte/bilan", label: "Bilan mensuel" },
  ] as const;
  return (
    <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${t.key === current ? "bg-ccr-ink text-ccr-cream" : "bg-white text-ccr-ink/70 ring-1 ring-ccr-ink/10 hover:text-ccr-ink"}`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
