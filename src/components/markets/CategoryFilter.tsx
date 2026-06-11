"use client";

import Link from "next/link";
import { CATEGORIES } from "@/config/categories";
import { cn } from "@/lib/utils";

const SORTS = [
  { value: "trending", label: "Trending" },
  { value: "volume", label: "Volume" },
  { value: "closing", label: "Closing Soon" },
  { value: "newest", label: "Newest" },
  { value: "liquidity", label: "Liquidity" },
];

export function CategoryFilter({ active, sort }: { active?: string; sort?: string }) {
  const currentSort = sort ?? "trending";
  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto scrollbar-none">
        {SORTS.map((s) => (
          <Link
            key={s.value}
            href={`/markets?sort=${s.value}${active ? `&category=${active}` : ""}`}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm whitespace-nowrap border transition-colors",
              currentSort === s.value
                ? "border-accent/50 bg-accent/10 text-accent"
                : "border-border text-muted hover:text-foreground"
            )}
          >
            {s.label}
          </Link>
        ))}
      </div>
      <div className="flex gap-2 overflow-x-auto scrollbar-none">
        <Link
          href={`/markets?sort=${currentSort}`}
          className={cn(
            "rounded-full px-4 py-1.5 text-sm whitespace-nowrap border transition-colors",
            !active
              ? "border-foreground/40 bg-surface-hover"
              : "border-border text-muted hover:text-foreground"
          )}
        >
          All
        </Link>
        {CATEGORIES.map((c) => (
          <Link
            key={c.value}
            href={`/markets?sort=${currentSort}&category=${c.value}`}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm whitespace-nowrap border transition-colors",
              active === c.value
                ? "border-foreground/40 bg-surface-hover"
                : "border-border text-muted hover:text-foreground"
            )}
          >
            {c.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
