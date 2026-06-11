"use client";

import Link from "next/link";
import { Trophy, Flame, Crown, Star, Target, Zap, Medal, TrendingUp, Coins } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WalletPanel } from "@/components/portfolio/WalletPanel";
import { cn, formatCurrency, formatCompact } from "@/lib/utils";

const BADGE_META: Record<string, { label: string; icon: React.ReactNode }> = {
  FIRST_TRADE: { label: "First Trade", icon: <Zap className="h-4 w-4" /> },
  TEN_TRADES: { label: "10 Trades", icon: <Target className="h-4 w-4" /> },
  HUNDRED_TRADES: { label: "100 Trades", icon: <Medal className="h-4 w-4" /> },
  FIRST_WIN: { label: "First Win", icon: <Star className="h-4 w-4" /> },
  HOT_STREAK: { label: "Hot Streak", icon: <Flame className="h-4 w-4" /> },
  WHALE: { label: "Whale", icon: <Coins className="h-4 w-4" /> },
  ORACLE: { label: "Oracle", icon: <Crown className="h-4 w-4" /> },
  EARLY_ADOPTER: { label: "Early Adopter", icon: <Star className="h-4 w-4" /> },
  MARKET_MAKER: { label: "Market Maker", icon: <TrendingUp className="h-4 w-4" /> },
  TOP_TRADER: { label: "Top Trader", icon: <Trophy className="h-4 w-4" /> },
};

interface PositionRow {
  id: string;
  slug: string;
  question: string;
  side: "YES" | "NO";
  shares: number;
  avgEntryPrice: number;
  currentPrice: number;
  currentValue: number;
  unrealizedPnl: number;
  currency: "SOL" | "USDC";
  status: string;
}

interface TradeRow {
  id: string;
  question: string;
  slug: string;
  side: "YES" | "NO";
  action: "BUY" | "SELL";
  shares: number;
  price: number;
  total: number;
  currency: "SOL" | "USDC";
  createdAt: string;
}

interface LedgerRow {
  id: string;
  type: string;
  currency: "SOL" | "USDC";
  amount: number;
  createdAt: string;
}

export function PortfolioView({
  user,
  positionsValue,
  positions,
  trades,
  ledger,
}: {
  user: {
    name: string;
    balanceSol: number;
    balanceUsdc: number;
    totalPnl: number;
    totalVolume: number;
    winCount: number;
    lossCount: number;
    tradeCount: number;
    preferredCurrency: "SOL" | "USDC";
    achievements: string[];
    hasWallet: boolean;
  };
  positionsValue: number;
  positions: PositionRow[];
  trades: TradeRow[];
  ledger: LedgerRow[];
}) {
  const settled = user.winCount + user.lossCount;
  const winRate = settled > 0 ? Math.round((user.winCount / settled) * 100) : 0;
  const unrealized = positions.reduce((s, p) => s + p.unrealizedPnl, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6">Portfolio</h1>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-8">
        <Stat
          label="Portfolio value"
          value={formatCurrency(user.balanceUsdc + positionsValue, "USDC")}
          sub={`+ ${formatCurrency(user.balanceSol, "SOL")}`}
        />
        <Stat
          label="Total PnL"
          value={`${user.totalPnl >= 0 ? "+" : ""}${formatCurrency(user.totalPnl)}`}
          tone={user.totalPnl >= 0 ? "positive" : "negative"}
          sub={`${unrealized >= 0 ? "+" : ""}${formatCurrency(unrealized)} unrealized`}
        />
        <Stat label="Win rate" value={`${winRate}%`} sub={`${settled} settled markets`} />
        <Stat
          label="Volume traded"
          value={formatCompact(user.totalVolume)}
          sub={`${user.tradeCount} trades`}
        />
      </div>

      {user.achievements.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {user.achievements.map((badge) => {
            const meta = BADGE_META[badge];
            return (
              <Badge key={badge} variant="accent" className="px-3 py-1.5">
                {meta?.icon}
                {meta?.label ?? badge}
              </Badge>
            );
          })}
        </div>
      )}

      <Tabs defaultValue="positions">
        <TabsList>
          <TabsTrigger value="positions">Open Positions</TabsTrigger>
          <TabsTrigger value="history">Trade History</TabsTrigger>
          <TabsTrigger value="wallet">Deposits & Withdrawals</TabsTrigger>
          <TabsTrigger value="ledger">Ledger</TabsTrigger>
        </TabsList>

        <TabsContent value="positions">
          <Card className="divide-y divide-border">
            {positions.length === 0 && (
              <p className="p-6 text-sm text-muted">
                No open positions.{" "}
                <Link href="/markets" className="text-accent hover:underline">
                  Browse markets
                </Link>{" "}
                to start trading.
              </p>
            )}
            {positions.map((p) => (
              <Link
                key={p.id}
                href={`/markets/${p.slug}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-surface-hover transition-colors"
              >
                <span className="flex-1 min-w-48 font-medium text-sm">{p.question}</span>
                <span
                  className={cn(
                    "font-semibold text-sm",
                    p.side === "YES" ? "text-positive" : "text-negative"
                  )}
                >
                  {p.side}
                </span>
                <span className="font-mono text-sm text-muted">
                  {formatCompact(p.shares)} @ {(p.avgEntryPrice * 100).toFixed(0)}¢
                </span>
                <span className="font-mono text-sm">
                  now {(p.currentPrice * 100).toFixed(0)}¢
                </span>
                <span
                  className={cn(
                    "font-mono text-sm font-semibold w-24 text-right",
                    p.unrealizedPnl >= 0 ? "text-positive" : "text-negative"
                  )}
                >
                  {p.unrealizedPnl >= 0 ? "+" : ""}
                  {formatCurrency(p.unrealizedPnl, p.currency)}
                </span>
              </Link>
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card className="divide-y divide-border">
            {trades.length === 0 && <p className="p-6 text-sm text-muted">No trades yet.</p>}
            {trades.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5 text-sm">
                <span className="text-xs text-muted w-20">
                  {new Date(t.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
                <Link href={`/markets/${t.slug}`} className="flex-1 min-w-48 font-medium hover:text-accent-soft truncate">
                  {t.question}
                </Link>
                <span className={t.action === "BUY" ? "text-positive" : "text-negative"}>
                  {t.action}
                </span>
                <span className={cn("font-semibold", t.side === "YES" ? "text-positive" : "text-negative")}>
                  {t.side}
                </span>
                <span className="font-mono text-muted">
                  {formatCompact(t.shares)} @ {(t.price * 100).toFixed(0)}¢
                </span>
                <span className="font-mono w-24 text-right">{formatCurrency(t.total, t.currency)}</span>
              </div>
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="wallet">
          <WalletPanel
            balanceSol={user.balanceSol}
            balanceUsdc={user.balanceUsdc}
            hasWallet={user.hasWallet}
          />
        </TabsContent>

        <TabsContent value="ledger">
          <Card className="divide-y divide-border">
            {ledger.length === 0 && <p className="p-6 text-sm text-muted">No activity yet.</p>}
            {ledger.map((l) => (
              <div key={l.id} className="flex items-center gap-4 px-5 py-3 text-sm">
                <span className="text-xs text-muted w-20">
                  {new Date(l.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
                <span className="flex-1 text-muted">{l.type.replace(/_/g, " ").toLowerCase()}</span>
                <span
                  className={cn(
                    "font-mono font-medium",
                    l.amount >= 0 ? "text-positive" : "text-negative"
                  )}
                >
                  {l.amount >= 0 ? "+" : ""}
                  {formatCurrency(l.amount, l.currency)}
                </span>
              </div>
            ))}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "positive" | "negative";
}) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted mb-1">{label}</p>
      <p
        className={cn(
          "text-lg sm:text-xl font-bold font-mono",
          tone === "positive" && "text-positive",
          tone === "negative" && "text-negative"
        )}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-muted mt-0.5">{sub}</p>}
    </Card>
  );
}
