"use client";

import { useEffect, useRef } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";

/**
 * Site-wide ambient background: soft gradient washes, floating orbs,
 * and a subtle grid. Transform-only animation, zero layout cost.
 */
export function AnimatedBackground() {
  const reduceMotion = useReducedMotion();
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const smx = useSpring(mx, { stiffness: 40, damping: 20 });
  const smy = useSpring(my, { stiffness: 40, damping: 20 });

  const rotateY = useTransform(smx, [0, 1], [-5, 5]);
  const rotateX = useTransform(smy, [0, 1], [3, -3]);

  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduceMotion) return;
    const onMove = (e: PointerEvent) => {
      mx.set(e.clientX / window.innerWidth);
      my.set(e.clientY / window.innerHeight);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [mx, my, reduceMotion]);

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ perspective: 1200 }}
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 50% at 50% -8%, rgba(0,229,195,0.10), transparent 58%)," +
            "radial-gradient(ellipse 40% 35% at 90% 25%, rgba(91,156,246,0.06), transparent)," +
            "radial-gradient(ellipse 45% 40% at 5% 70%, rgba(29,209,161,0.05), transparent)," +
            "radial-gradient(ellipse 35% 30% at 75% 90%, rgba(255,122,89,0.04), transparent)",
        }}
      />

      <motion.div
        className="absolute inset-0"
        style={
          reduceMotion
            ? undefined
            : { rotateX, rotateY, transformStyle: "preserve-3d" }
        }
      >
        <div
          className="absolute inset-x-[-20%] bottom-[-12%] h-[55%] opacity-[0.12]"
          style={{
            transform: "rotateX(64deg)",
            transformOrigin: "bottom",
            backgroundImage:
              "linear-gradient(rgba(0,229,195,0.35) 1px, transparent 1px)," +
              "linear-gradient(90deg, rgba(0,229,195,0.35) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "linear-gradient(to top, rgba(0,0,0,0.8), transparent 85%)",
            WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.8), transparent 85%)",
          }}
        />

        <Ring depth={-300} x="14%" y="18%" size={140} hue="accent" duration={14} delay={0} />
        <Ring depth={-120} x="80%" y="12%" size={90} hue="sky" duration={12} delay={1.2} />
        <Ring depth={-420} x="65%" y="55%" size={200} hue="accent" duration={18} delay={0.5} />
        <Ring depth={-80} x="8%" y="68%" size={75} hue="pitch" duration={10} delay={2} />
        <Ring depth={-240} x="86%" y="72%" size={120} hue="coral" duration={16} delay={0.8} />

        <Orb x="24%" y="34%" size={400} color="rgba(0,229,195,0.06)" duration={20} />
        <Orb x="72%" y="46%" size={340} color="rgba(91,156,246,0.045)" duration={24} />
        <Orb x="50%" y="80%" size={380} color="rgba(29,209,161,0.04)" duration={27} />
      </motion.div>

      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 90% 70% at 50% 45%, transparent 55%, rgba(9,11,15,0.78))",
        }}
      />
    </div>
  );
}

const HUES = {
  accent: { stroke: "rgba(0,229,195,0.45)", fill: "rgba(0,229,195,0.04)", glow: "rgba(0,229,195,0.2)" },
  sky: { stroke: "rgba(91,156,246,0.4)", fill: "rgba(91,156,246,0.04)", glow: "rgba(91,156,246,0.18)" },
  pitch: { stroke: "rgba(29,209,161,0.4)", fill: "rgba(29,209,161,0.04)", glow: "rgba(29,209,161,0.18)" },
  coral: { stroke: "rgba(255,122,89,0.38)", fill: "rgba(255,122,89,0.04)", glow: "rgba(255,122,89,0.16)" },
} as const;

function Ring({
  depth,
  x,
  y,
  size,
  hue,
  duration,
  delay,
}: {
  depth: number;
  x: string;
  y: string;
  size: number;
  hue: keyof typeof HUES;
  duration: number;
  delay: number;
}) {
  const reduceMotion = useReducedMotion();
  const c = HUES[hue];

  return (
    <motion.div
      className="absolute"
      style={{
        left: x,
        top: y,
        width: size,
        height: size,
        transform: `translateZ(${depth}px)`,
        filter: `drop-shadow(0 0 ${size / 7}px ${c.glow})`,
      }}
      animate={
        reduceMotion
          ? undefined
          : { y: [0, -18, 0], rotate: [0, 6, 0] }
      }
      transition={{ duration, delay, repeat: Infinity, ease: "easeInOut" }}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <circle
          cx="50"
          cy="50"
          r="42"
          stroke={c.stroke}
          strokeWidth="1.5"
          fill={c.fill}
        />
        <ellipse
          cx="50"
          cy="50"
          rx="42"
          ry="16"
          stroke={c.stroke}
          strokeWidth="1"
          opacity="0.5"
        />
        <path d="M8 50h84" stroke={c.stroke} strokeWidth="0.8" opacity="0.35" />
      </svg>
    </motion.div>
  );
}

function Orb({
  x,
  y,
  size,
  color,
  duration,
}: {
  x: string;
  y: string;
  size: number;
  color: string;
  duration: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className="absolute rounded-full"
      style={{
        left: x,
        top: y,
        width: size,
        height: size,
        marginLeft: -size / 2,
        marginTop: -size / 2,
        background: `radial-gradient(circle, ${color} 0%, transparent 70%)`,
      }}
      animate={reduceMotion ? undefined : { x: [0, 35, -20, 0], y: [0, -25, 18, 0] }}
      transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}
