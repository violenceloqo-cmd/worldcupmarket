"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { MarketCard, type MarketCardData } from "@/components/markets/MarketCard";
import { cn } from "@/lib/utils";

const ACCENTS = {
  accent: "from-accent/80 to-accent/0 text-accent",
  positive: "from-positive/80 to-positive/0 text-positive",
  sky: "from-sky/80 to-sky/0 text-sky",
  violet: "from-violet/80 to-violet/0 text-violet",
} as const;

export function MarketSection({
  title,
  subtitle,
  href,
  markets,
  accent = "accent",
}: {
  title: string;
  subtitle?: string;
  href: string;
  markets: MarketCardData[];
  accent?: keyof typeof ACCENTS;
}) {
  const reduceMotion = useReducedMotion();
  if (markets.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <motion.div
        initial={reduceMotion ? undefined : { opacity: 0, x: -16 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.5 }}
        className="mb-6 flex items-end justify-between"
      >
        <div>
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className={cn("h-7 w-1 rounded-full bg-gradient-to-b", ACCENTS[accent])}
            />
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
          </div>
          {subtitle && <p className="mt-1 pl-4 text-sm text-muted">{subtitle}</p>}
        </div>
        <Link
          href={href}
          className="group flex shrink-0 items-center gap-1 text-sm text-muted transition-colors hover:text-accent"
        >
          See all
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {markets.map((m, i) => (
          <MarketCard key={m.slug} market={m} index={i} />
        ))}
      </div>
    </section>
  );
}
