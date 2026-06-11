"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Clock, Droplets, BarChart3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABELS } from "@/config/categories";
import { cn, formatCompact, timeRemaining } from "@/lib/utils";
import type { MarketCategory } from "@prisma/client";

export interface MarketCardData {
  slug: string;
  question: string;
  category: MarketCategory;
  yesPrice: number;
  volume: number;
  liquidity: number;
  closesAt: string | Date;
  currency: "SOL" | "USDC";
}

export function MarketCard({
  market,
  index = 0,
}: {
  market: MarketCardData;
  index?: number;
}) {
  const reduceMotion = useReducedMotion();
  const pct = Math.round(market.yesPrice * 100);
  const leaning = pct >= 50;

  return (
    <motion.div
      initial={reduceMotion ? undefined : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.45, delay: (index % 4) * 0.07, ease: [0.21, 0.6, 0.35, 1] }}
      whileHover={reduceMotion ? undefined : { y: -5, transition: { duration: 0.18 } }}
      className="h-full"
    >
      <Link href={`/markets/${market.slug}`} className="group block h-full">
        <div
          className={cn(
            "glass-card relative flex h-full flex-col rounded-2xl p-4 transition-shadow duration-300",
            "group-hover:glow-accent"
          )}
        >
          {/* top accent line keyed to probability */}
          <div
            aria-hidden
            className="absolute inset-x-4 top-0 h-px rounded-full opacity-70"
            style={{
              background: `linear-gradient(90deg, var(--positive) ${pct}%, var(--negative) ${pct}%)`,
            }}
          />

          <div className="mb-3 flex items-start justify-between gap-3">
            <Badge variant="outline">{CATEGORY_LABELS[market.category]}</Badge>
            <Badge variant="default" className="shrink-0">
              <Clock className="h-3 w-3" />
              {timeRemaining(market.closesAt)}
            </Badge>
          </div>

          <h3 className="min-h-10 font-medium leading-snug line-clamp-2 transition-colors group-hover:text-accent-soft">
            {market.question}
          </h3>

          <div className="mt-4 flex items-center gap-3">
            <ProbabilityRing pct={pct} />
            <div className="flex-1">
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-semibold text-positive">YES {pct}%</span>
                <span className="font-semibold text-negative">NO {100 - pct}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-negative/25">
                <motion.div
                  className="h-full rounded-full"
                  style={{
                    background: "linear-gradient(90deg, var(--positive-deep), var(--positive))",
                    boxShadow: "0 0 10px rgba(46,231,132,0.45)",
                  }}
                  initial={reduceMotion ? { width: `${pct}%` } : { width: 0 }}
                  whileInView={{ width: `${pct}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: 0.25, ease: "easeOut" }}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 font-mono text-xs text-muted">
            <span className="flex items-center gap-1">
              <BarChart3 className="h-3.5 w-3.5 text-sky" />
              {formatCompact(market.volume)} vol
            </span>
            <span className="flex items-center gap-1">
              <Droplets className="h-3.5 w-3.5 text-violet" />
              {formatCompact(market.liquidity)} liq
            </span>
            <span
              className={cn(
                "rounded-md px-1.5 py-0.5 font-semibold",
                leaning ? "bg-positive/15 text-positive" : "bg-negative/15 text-negative"
              )}
            >
              {leaning ? "YES" : "NO"} leads
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function ProbabilityRing({ pct }: { pct: number }) {
  const reduceMotion = useReducedMotion();
  const r = 20;
  const c = 2 * Math.PI * r;
  const color = pct >= 50 ? "var(--positive)" : "var(--negative)";

  return (
    <div className="relative h-13 w-13 shrink-0" style={{ width: 52, height: 52 }}>
      <svg viewBox="0 0 48 48" className="h-full w-full -rotate-90">
        <circle cx="24" cy="24" r={r} fill="none" stroke="var(--border)" strokeWidth="4" />
        <motion.circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          style={{ filter: `drop-shadow(0 0 4px ${color})` }}
          initial={reduceMotion ? { strokeDashoffset: c * (1 - pct / 100) } : { strokeDashoffset: c }}
          whileInView={{ strokeDashoffset: c * (1 - pct / 100) }}
          viewport={{ once: true }}
          transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-xs font-bold">
        {pct}%
      </span>
    </div>
  );
}
