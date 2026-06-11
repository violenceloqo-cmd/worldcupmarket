import Link from "next/link";
import { getAuthSession } from "@/lib/auth/config";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { SocialXLink } from "@/components/brand/SocialXLink";
import { NavUser } from "./NavUser";

const links = [
  { href: "/markets", label: "Markets" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/portfolio", label: "Portfolio" },
];

export async function Navbar() {
  const session = await getAuthSession();

  return (
    <header className="glass sticky top-0 z-50 border-x-0 border-t-0 border-b border-border/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" aria-label="WorldCup Markets home">
            <Logo className="hidden sm:inline-flex" />
            <Logo compact className="sm:hidden" />
          </Link>
          <nav className="hidden md:flex items-center gap-1 text-sm text-muted">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-lg px-3 py-2 transition-colors hover:bg-surface-hover hover:text-foreground"
              >
                {l.label}
              </Link>
            ))}
            {session?.user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="rounded-lg px-3 py-2 transition-colors hover:bg-surface-hover hover:text-foreground"
              >
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <SocialXLink className="h-8 w-8" />
          {session?.user ? (
            <NavUser
              name={session.user.name ?? session.user.username ?? "Trader"}
              image={session.user.image}
            />
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Log in</Link>
              </Button>
              <Button variant="accent" size="sm" className="glow-accent" asChild>
                <Link href="/login">Sign up</Link>
              </Button>
            </>
          )}
        </div>
      </div>

      <nav className="flex md:hidden items-center gap-5 overflow-x-auto px-4 pb-3 text-sm text-muted scrollbar-none">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="whitespace-nowrap hover:text-foreground">
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
