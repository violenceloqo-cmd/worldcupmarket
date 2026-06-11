"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useInView,
  useReducedMotion,
} from "framer-motion";
import { ArrowRight, Sparkles, ShieldCheck, Zap, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GoogleSignInButton } from "@/components/auth/LoginButtons";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } },
};

const item = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.21, 0.6, 0.35, 1] as const } },
};

export function Hero({
  stats,
}: {
  stats: { volume: number; markets: number; traders: number };
}) {
  return (
    <section className="relative overflow-hidden">
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.1fr_0.9fr]">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="text-center lg:text-left"
        >
          <motion.div variants={item}>
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-4 py-1.5 text-sm font-medium text-accent glow-accent">
              <Sparkles className="h-4 w-4" />
              FIFA World Cup 2026 — markets are live
            </span>
          </motion.div>

          <motion.h1
            variants={item}
            className="mx-auto mt-6 max-w-2xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:mx-0"
          >
            The beautiful game,
            <br />
            <span className="accent-gradient-text">priced in real time.</span>
          </motion.h1>

          <motion.p
            variants={item}
            className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-muted lg:mx-0"
          >
            Trade probabilities, not bets. Buy YES or NO shares on football
            outcomes with SOL or USDC — from group-stage upsets to the final
            whistle.
          </motion.p>

          <motion.div
            variants={item}
            className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap lg:justify-start sm:justify-center"
          >
            <Button variant="accent" size="lg" className="glow-accent min-w-44" asChild>
              <Link href="/markets">
                Explore Markets <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <GoogleSignInButton className="min-w-44" size="lg" variant="outline" fullWidth={false} />
            <Button variant="outline" size="lg" className="min-w-44 text-foreground" asChild>
              <Link href="/login">Connect Wallet</Link>
            </Button>
          </motion.div>

          <motion.div
            variants={item}
            className="mt-10 grid grid-cols-3 gap-4 border-t border-border/60 pt-7"
          >
            <Stat value={stats.volume} prefix="$" suffix="+" label="Volume traded" />
            <Stat value={stats.markets} label="Live markets" />
            <Stat value={stats.traders} suffix="+" label="Traders" />
          </motion.div>

          <motion.div
            variants={item}
            className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted lg:justify-start"
          >
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-positive" /> Audited ledger
            </span>
            <span className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-accent" /> Instant settlement
            </span>
            <span className="flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-sky" /> Solana powered
            </span>
          </motion.div>
        </motion.div>

        <FloatingMarketCard />
      </div>
    </section>
  );
}

/** Animated odometer-style counter that starts when scrolled into view. */
function Stat({
  value,
  label,
  prefix = "",
  suffix = "",
}: {
  value: number;
  label: string;
  prefix?: string;
  suffix?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(reduceMotion ? value : 0);

  useEffect(() => {
    if (!inView || reduceMotion) return;
    const duration = 1400;
    const start = performance.now();
    let raf: number;
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(value * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, reduceMotion]);

  const formatted =
    display >= 1_000_000
      ? `${(display / 1_000_000).toFixed(1)}M`
      : display >= 1_000
        ? `${(display / 1_000).toFixed(0)}K`
        : String(display);

  return (
    <div ref={ref} className="text-center lg:text-left">
      <p className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
        {prefix}
        {formatted}
        <span className="text-accent">{suffix}</span>
      </p>
      <p className="mt-1 text-xs text-muted">{label}</p>
    </div>
  );
}

/** 3D-tilting glass market card that follows the cursor. */
function FloatingMarketCard() {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [12, -12]), { stiffness: 120, damping: 16 });
  const ry = useSpring(useTransform(mx, [0, 1], [-14, 14]), { stiffness: 120, damping: 16 });
  const sheenX = useTransform(mx, [0, 1], ["20%", "80%"]);

  function onMove(e: React.PointerEvent) {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set((e.clientX - rect.left) / rect.width);
    my.set((e.clientY - rect.top) / rect.height);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, delay: 0.35, ease: [0.21, 0.6, 0.35, 1] }}
      className="relative mx-auto hidden w-full max-w-md lg:block"
      style={{ perspective: 1000 }}
    >
      <motion.div
        ref={ref}
        onPointerMove={reduceMotion ? undefined : onMove}
        onPointerLeave={() => {
          mx.set(0.5);
          my.set(0.5);
        }}
        style={reduceMotion ? undefined : { rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className="glass-card relative rounded-2xl p-6 shadow-2xl"
      >
        {/* sheen */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-2xl"
          style={{
            background: useTransform(
              sheenX,
              (x) => `radial-gradient(420px circle at ${x} 25%, rgba(167,255,240,0.10), transparent 65%)`
            ),
          }}
        />

        <div style={{ transform: "translateZ(35px)" }}>
          <div className="mb-4 flex items-center justify-between">
            <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent">
              Tournament Winner
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <span className="relative flex h-2 w-2">
                <span className="absolute h-full w-full animate-ping rounded-full bg-positive opacity-60" />
                <span className="relative h-2 w-2 rounded-full bg-positive" />
              </span>
              Live
            </span>
          </div>

          <h3 className="text-lg font-semibold leading-snug">
            Will Brazil win the 2026 FIFA World Cup?
          </h3>

          <div className="mt-5 flex items-end justify-between">
            <div>
              <p className="font-mono text-4xl font-bold text-positive">23%</p>
              <p className="mt-1 text-xs text-muted">implied probability</p>
            </div>
            <MiniSparkline />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3" style={{ transform: "translateZ(20px)" }}>
            <div className="rounded-xl border border-positive/40 bg-positive/10 py-3 text-center font-semibold text-positive glow-positive">
              Buy YES 23¢
            </div>
            <div className="rounded-xl border border-negative/40 bg-negative/10 py-3 text-center font-semibold text-negative">
              Buy NO 77¢
            </div>
          </div>

          <div className="mt-4 flex justify-between font-mono text-xs text-muted">
            <span>$1.24M volume</span>
            <span>$340K liquidity</span>
          </div>
        </div>
      </motion.div>

      {/* floor shadow */}
      <div
        aria-hidden
        className="absolute -bottom-8 left-1/2 h-10 w-3/4 -translate-x-1/2 rounded-[100%] bg-black/50 blur-2xl"
      />
    </motion.div>
  );
}

function MiniSparkline() {
  const reduceMotion = useReducedMotion();
  return (
    <svg viewBox="0 0 120 44" className="h-11 w-32" fill="none">
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1dd1a1" stopOpacity="0.3" />
          <stop offset="1" stopColor="#1dd1a1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path
        d="M2 36 18 32l12 4 14-10 12 3 16-8 14 5 18-14 12 4"
        stroke="#1dd1a1"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduceMotion ? undefined : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.6, delay: 0.8, ease: "easeOut" }}
      />
      <path
        d="M2 36 18 32l12 4 14-10 12 3 16-8 14 5 18-14 12 4V44H2Z"
        fill="url(#sparkFill)"
        opacity="0.8"
      />
    </svg>
  );
}
