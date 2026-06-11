"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Crown } from "lucide-react";
import { cn, formatCompact } from "@/lib/utils";

export interface TraderRow {
  username: string | null;
  name: string | null;
  totalPnl: number;
  totalVolume: number;
  winCount: number;
  lossCount: number;
}

const RANK_STYLE = [
  "border-accent/50 bg-accent/15 text-accent glow-accent",
  "border-zinc-400/40 bg-zinc-400/10 text-zinc-300",
  "border-amber-700/50 bg-amber-700/15 text-amber-500",
];

export function TopTraders({ traders }: { traders: TraderRow[] }) {
  const reduceMotion = useReducedMotion();

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <motion.div
        initial={reduceMotion ? undefined : { opacity: 0, x: -16 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.5 }}
        className="mb-6 flex items-end justify-between"
      >
        <div className="flex items-center gap-3">
          <span aria-hidden className="h-7 w-1 rounded-full bg-gradient-to-b from-accent/80 to-accent/0" />
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Top Traders</h2>
        </div>
        <Link
          href="/leaderboard"
          className="group flex items-center gap-1 text-sm text-muted transition-colors hover:text-accent"
        >
          Leaderboard
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </motion.div>

      <div className="glass-card overflow-hidden rounded-2xl">
        {traders.map((t, i) => {
          const total = t.winCount + t.lossCount;
          const winRate = total > 0 ? Math.round((t.winCount / total) * 100) : 0;
          return (
            <motion.div
              key={t.username ?? i}
              initial={reduceMotion ? undefined : { opacity: 0, x: -12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-20px" }}
              transition={{ duration: 0.35, delay: i * 0.05 }}
              className={cn(
                "flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-hover/60",
                i > 0 && "border-t border-border/60"
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-bold",
                  RANK_STYLE[i] ?? "border-border text-muted"
                )}
              >
                {i === 0 ? <Crown className="h-4 w-4" /> : i + 1}
              </span>
              <span className="flex-1 truncate font-medium">@{t.username ?? "anon"}</span>
              <span className="hidden font-mono text-sm text-muted sm:block">
                {formatCompact(t.totalVolume)} vol
              </span>
              <span className="hidden font-mono text-sm text-muted sm:block">{winRate}% wins</span>
              <span
                className={cn(
                  "min-w-20 text-right font-mono font-bold",
                  t.totalPnl >= 0 ? "text-positive" : "text-negative"
                )}
              >
                {t.totalPnl >= 0 ? "+" : ""}
                {formatCompact(t.totalPnl)}
              </span>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
