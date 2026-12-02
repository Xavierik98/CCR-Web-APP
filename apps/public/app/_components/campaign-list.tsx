import Link from "next/link";
import { periode, type Campagne } from "../_data/engagements";
import { Icon } from "./icon";

// Campagnes ouvertes, en liste façon réglages iOS : une ligne par campagne.
export function CampaignList({ campagnes }: { campagnes: Campagne[] }) {
  return (
    <ul className="overflow-hidden rounded-3xl border border-ccr-ink/[0.06] bg-white shadow-[0_20px_50px_-30px_rgba(32,28,22,0.4)]">
      {campagnes.map((c, i) => (
        <li key={c.id} className={i ? "border-t border-ccr-ink/[0.06]" : ""}>
          <Link href={`/engagement/${c.id}`} className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-ccr-cream sm:px-5">
            {c.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.image} alt="" className="h-12 w-12 shrink-0 rounded-2xl object-cover" />
            ) : (
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-ccr-gold to-ccr-magenta text-white">
                <Icon name="heart" className="h-5 w-5" />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{c.nom}</span>
              <span className="block text-xs text-ccr-ink/55">{periode(c)}</span>
            </span>
            <span className="hidden text-sm font-semibold text-ccr-magenta group-hover:underline sm:inline">Je m&rsquo;engage</span>
            <span aria-hidden="true" className="text-xl text-ccr-ink/30 transition-transform group-hover:translate-x-0.5">&rsaquo;</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
