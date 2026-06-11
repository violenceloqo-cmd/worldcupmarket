import Link from "next/link";
import { Medal } from "lucide-react";
import { getLeaderboard } from "@/lib/markets/queries";
import { Card } from "@/components/ui/card";
import { cn, formatCompact } from "@/lib/utils";

export const metadata = { title: "Leaderboard" };
export const revalidate = 60;

const TABS = [
  { key: "pnl", label: "Most Profitable" },
  { key: "volume", label: "Highest Volume" },
  { key: "accuracy", label: "Best Accuracy" },
] as const;

const medalColor = ["text-accent", "text-zinc-300", "text-amber-700"];

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string }>;
}) {
  const sp = await searchParams;
  const sort = (TABS.find((t) => t.key === sp.sort)?.key ?? "pnl") as
    | "pnl"
    | "volume"
    | "accuracy";
  const leaders = await getLeaderboard(sort, 50);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6">Leaderboard</h1>

      <div className="mb-6 flex gap-2 overflow-x-auto scrollbar-none">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/leaderboard?sort=${t.key}`}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm whitespace-nowrap transition-colors",
              sort === t.key
                ? "border-accent/50 bg-accent/10 text-accent"
                : "border-border text-muted hover:text-foreground"
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <Card className="divide-y divide-border">
        {leaders.map((u, i) => {
          const settled = u.winCount + u.lossCount;
          const winRate = settled > 0 ? Math.round((u.winCount / settled) * 100) : 0;
          const pnl = Number(u.totalPnl);
          return (
            <div key={u.id} className="flex items-center gap-4 px-5 py-4">
              <span className="w-9 flex items-center font-mono text-sm text-muted">
                {i < 3 ? <Medal className={`h-5 w-5 ${medalColor[i]}`} /> : `#${i + 1}`}
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">@{u.username ?? "anon"}</p>
                <p className="text-xs text-muted">{u.tradeCount} trades</p>
              </div>
              <div className="hidden sm:block text-right">
                <p className="font-mono text-sm">{formatCompact(Number(u.totalVolume))}</p>
                <p className="text-xs text-muted">volume</p>
              </div>
              <div className="hidden sm:block text-right">
                <p className="font-mono text-sm">{winRate}%</p>
                <p className="text-xs text-muted">win rate</p>
              </div>
              <div className="text-right w-24">
                <p
                  className={cn(
                    "font-mono font-semibold",
                    pnl >= 0 ? "text-positive" : "text-negative"
                  )}
                >
                  {pnl >= 0 ? "+" : ""}
                  {formatCompact(pnl)}
                </p>
                <p className="text-xs text-muted">PnL</p>
              </div>
            </div>
          );
        })}
      </Card>
    </div>
  );
}
