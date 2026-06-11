import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function SocialXLink({ className }: { className?: string }) {
  return (
    <a
      href={siteConfig.links.x}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Follow WorldCup Markets on X"
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border/70 text-muted transition-colors hover:border-accent/40 hover:bg-accent/10 hover:text-accent",
        className,
      )}
    >
      <XIcon className="h-4 w-4" />
    </a>
  );
}
