import { cn } from "@/lib/utils";

/**
 * WorldCup Markets brand mark: a clean football orb with latitude seams
 * and a bold rising probability line.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-9 w-9", className)}
      aria-hidden
    >
      <defs>
        <linearGradient id="wcm-accent" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#a7fff0" />
          <stop offset="0.5" stopColor="#00e5c3" />
          <stop offset="1" stopColor="#007a68" />
        </linearGradient>
        <linearGradient id="wcm-line" x1="14" y1="32" x2="36" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0a9e78" />
          <stop offset="1" stopColor="#1dd1a1" />
        </linearGradient>
      </defs>

      {/* Football orb */}
      <circle
        cx="24"
        cy="24"
        r="19"
        stroke="url(#wcm-accent)"
        strokeWidth="2.2"
        fill="rgba(0,229,195,0.06)"
      />
      {/* Latitude seams */}
      <ellipse
        cx="24"
        cy="24"
        rx="19"
        ry="7.5"
        stroke="url(#wcm-accent)"
        strokeWidth="1.2"
        opacity="0.45"
      />
      <path
        d="M5.5 24h37"
        stroke="url(#wcm-accent)"
        strokeWidth="1.2"
        opacity="0.35"
      />
      <path
        d="M24 5v38"
        stroke="url(#wcm-accent)"
        strokeWidth="1.2"
        opacity="0.25"
      />
      {/* Rising probability line */}
      <path
        d="M13 30.5 19.5 25.5 24 28.5 35 17.5"
        stroke="url(#wcm-line)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="35" cy="17.5" r="2.2" fill="#1dd1a1" />
    </svg>
  );
}

export function Logo({
  className,
  markClassName,
  compact = false,
}: {
  className?: string;
  markClassName?: string;
  compact?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <LogoMark className={markClassName} />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-extrabold tracking-tight text-foreground">
            WORLDCUP
            <span className="accent-gradient-text"> MARKETS</span>
          </span>
          <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.32em] text-muted">
            Football Prediction
          </span>
        </span>
      )}
    </span>
  );
}
