import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { SocialXLink } from "@/components/brand/SocialXLink";

export function Footer() {
  return (
    <footer className="relative mt-auto border-t border-border/70 bg-background-raised/60 backdrop-blur-sm">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 text-sm">
        <div>
          <Logo className="mb-4" />
          <p className="text-muted leading-relaxed">
            Football prediction markets. Trade probabilities, not bets.
          </p>
          <SocialXLink className="mt-4" />
        </div>
        <FooterCol
          title="Markets"
          links={[
            ["Browse all", "/markets"],
            ["Trending", "/markets?sort=trending"],
            ["Closing soon", "/markets?sort=closing"],
            ["Leaderboard", "/leaderboard"],
          ]}
        />
        <FooterCol
          title="Platform"
          links={[
            ["Portfolio", "/portfolio"],
            ["Create market", "/create-market"],
            ["How it works", "/#how-it-works"],
          ]}
        />
        <FooterCol
          title="Legal"
          links={[
            ["Terms of Service", "/legal/terms"],
            ["Privacy", "/legal/privacy"],
            ["Responsible trading", "/legal/responsible"],
          ]}
        />
      </div>
      <div className="border-t border-border/70 py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} WorldCup Markets. Trading involves risk. Not available in all jurisdictions.
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <div className="font-semibold mb-3">{title}</div>
      <ul className="space-y-2 text-muted">
        {links.map(([label, href]) => (
          <li key={href}>
            <Link href={href} className="hover:text-foreground transition-colors">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
