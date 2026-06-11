import Link from "next/link";
import { TrendingUp, TrendingDown } from "lucide-react";

export interface TickerItem {
  slug: string;
  label: string;
  pct: number;
  up: boolean;
}

export function LiveTicker({ items }: { items: TickerItem[] }) {
  if (items.length === 0) return null;
  // Duplicate the list for a seamless infinite marquee
  const doubled = [...items, ...items];

  return (
    <div className="relative overflow-hidden border-y border-border/70 bg-background-raised/70 backdrop-blur-sm">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-background to-transparent" />

      <div className="flex items-center">
        <span className="z-20 flex shrink-0 items-center gap-1.5 border-r border-border/70 bg-background-raised px-4 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-accent">
          <span className="relative flex h-2 w-2">
            <span className="absolute h-full w-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative h-2 w-2 rounded-full bg-accent" />
          </span>
          Live
        </span>

        <div className="animate-ticker flex w-max items-center gap-10 py-2.5 pl-10">
          {doubled.map((item, i) => (
            <Link
              key={`${item.slug}-${i}`}
              href={`/markets/${item.slug}`}
              className="flex shrink-0 items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
            >
              <span className="max-w-60 truncate">{item.label}</span>
              <span
                className={`flex items-center gap-0.5 font-mono font-semibold ${
                  item.up ? "text-positive" : "text-negative"
                }`}
              >
                {item.pct}%
                {item.up ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
