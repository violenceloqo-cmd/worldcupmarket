"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CATEGORY_LABELS } from "@/config/categories";
import { cn, formatCompact, formatCurrency } from "@/lib/utils";
import type { MarketCategory } from "@prisma/client";

interface Kpis {
  marketCount: number;
  openMarkets: number;
  userCount: number;
  dailyVolume: number;
  dailyRevenue: number;
  dailyTrades: number;
  openInterest: number;
}

interface HistoryPoint {
  date: string;
  volume: number;
  revenue: number;
  users: number;
}

interface ProposalRow {
  id: string;
  question: string;
  category: MarketCategory;
  closesAt: string;
  initialLiquidity: number;
  currency: "SOL" | "USDC";
  submittedBy: string;
}

interface MarketRow {
  id: string;
  slug: string;
  question: string;
  status: string;
  closesAt: string;
  volume: number;
}

interface DisputeRow {
  id: string;
  question: string;
  slug: string;
  reason: string;
  username: string;
  status: string;
}

interface WithdrawalRow {
  id: string;
  username: string;
  amount: number;
  currency: "SOL" | "USDC";
  destination: string;
  requestedAt: string;
}

export function AdminDashboard({
  kpis,
  history,
  proposals,
  markets,
  disputes,
  withdrawals,
}: {
  kpis: Kpis;
  history: HistoryPoint[];
  proposals: ProposalRow[];
  markets: MarketRow[];
  disputes: DisputeRow[];
  withdrawals: WithdrawalRow[];
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6">Admin Dashboard</h1>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
        <Kpi label="Daily volume" value={formatCurrency(kpis.dailyVolume)} />
        <Kpi label="Daily revenue (fees)" value={formatCurrency(kpis.dailyRevenue)} tone="accent" />
        <Kpi label="Open interest" value={formatCompact(kpis.openInterest)} />
        <Kpi label="Users" value={String(kpis.userCount)} />
        <Kpi label="Markets (open/total)" value={`${kpis.openMarkets}/${kpis.marketCount}`} />
        <Kpi label="Trades (24h)" value={String(kpis.dailyTrades)} />
        <Kpi label="Pending proposals" value={String(proposals.length)} tone={proposals.length > 0 ? "accent" : undefined} />
        <Kpi label="Pending withdrawals" value={String(withdrawals.length)} tone={withdrawals.length > 0 ? "accent" : undefined} />
      </div>

      <Card className="p-5 mb-6">
        <h3 className="font-semibold mb-4">Daily volume (14d)</h3>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history} margin={{ top: 4, right: 4, bottom: 0, left: -10 }}>
              <defs>
                <linearGradient id="volFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00e5c3" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#00e5c3" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                stroke="#8b94a8"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(d) =>
                  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                }
              />
              <YAxis
                stroke="#8b94a8"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => formatCompact(v)}
              />
              <Tooltip
                contentStyle={{
                  background: "#131720",
                  border: "1px solid #262d3d",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                formatter={(v) => [formatCurrency(v as number), "Volume"]}
              />
              <Area type="monotone" dataKey="volume" stroke="#00e5c3" strokeWidth={2} fill="url(#volFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Tabs defaultValue="proposals">
        <TabsList>
          <TabsTrigger value="proposals">Proposals ({proposals.length})</TabsTrigger>
          <TabsTrigger value="resolve">Resolve ({markets.length})</TabsTrigger>
          <TabsTrigger value="disputes">Disputes ({disputes.length})</TabsTrigger>
          <TabsTrigger value="withdrawals">Withdrawals ({withdrawals.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="proposals">
          <Card className="divide-y divide-border">
            {proposals.length === 0 && (
              <p className="p-6 text-sm text-muted">No pending proposals.</p>
            )}
            {proposals.map((p) => (
              <ProposalItem key={p.id} proposal={p} />
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="resolve">
          <Card className="divide-y divide-border">
            {markets.length === 0 && (
              <p className="p-6 text-sm text-muted">No markets awaiting resolution.</p>
            )}
            {markets.map((m) => (
              <ResolveItem key={m.id} market={m} />
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="disputes">
          <Card className="divide-y divide-border">
            {disputes.length === 0 && <p className="p-6 text-sm text-muted">No open disputes.</p>}
            {disputes.map((d) => (
              <div key={d.id} className="px-5 py-4 space-y-1">
                <div className="flex items-center gap-2">
                  <Link href={`/markets/${d.slug}`} className="font-medium text-sm hover:text-accent-soft">
                    {d.question}
                  </Link>
                  <Badge variant="negative">{d.status}</Badge>
                </div>
                <p className="text-sm text-muted">
                  @{d.username}: {d.reason}
                </p>
              </div>
            ))}
          </Card>
        </TabsContent>

        <TabsContent value="withdrawals">
          <Card className="divide-y divide-border">
            {withdrawals.length === 0 && (
              <p className="p-6 text-sm text-muted">No pending withdrawals.</p>
            )}
            {withdrawals.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 text-sm">
                <span className="font-medium">@{w.username}</span>
                <span className="font-mono">{formatCurrency(w.amount, w.currency)}</span>
                <span className="flex-1 font-mono text-xs text-muted truncate">
                  → {w.destination}
                </span>
                <span className="text-xs text-muted">
                  {new Date(w.requestedAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string; tone?: "accent" }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted mb-1">{label}</p>
      <p className={cn("text-lg font-bold font-mono", tone === "accent" && "text-accent")}>{value}</p>
    </Card>
  );
}

function ProposalItem({ proposal }: { proposal: ProposalRow }) {
  const router = useRouter();
  const [notes, setNotes] = useState("");

  const review = useMutation({
    mutationFn: async (action: "APPROVE" | "REJECT") => {
      const res = await fetch(`/api/admin/proposals/${proposal.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reviewerNotes: notes || undefined }),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error?.message ?? "Review failed");
      }
      return res.json();
    },
    onSuccess: () => router.refresh(),
  });

  return (
    <div className="px-5 py-4 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-sm flex-1">{proposal.question}</span>
        <Badge variant="outline">{CATEGORY_LABELS[proposal.category]}</Badge>
      </div>
      <p className="text-xs text-muted">
        by @{proposal.submittedBy} · closes{" "}
        {new Date(proposal.closesAt).toLocaleDateString()} ·{" "}
        {formatCurrency(proposal.initialLiquidity, proposal.currency)} initial liquidity
      </p>
      <div className="flex items-center gap-2">
        <input
          className="flex-1 h-8 rounded-md border border-border bg-background px-2 text-xs"
          placeholder="Reviewer notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <Button
          size="sm"
          variant="yesSolid"
          disabled={review.isPending}
          onClick={() => review.mutate("APPROVE")}
        >
          Approve
        </Button>
        <Button
          size="sm"
          variant="noSolid"
          disabled={review.isPending}
          onClick={() => review.mutate("REJECT")}
        >
          Reject
        </Button>
      </div>
      {review.error && <p className="text-xs text-negative">{review.error.message}</p>}
    </div>
  );
}

function ResolveItem({ market }: { market: MarketRow }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState<"YES" | "NO" | "INVALID" | null>(null);

  const resolve = useMutation({
    mutationFn: async (outcome: "YES" | "NO" | "INVALID") => {
      const res = await fetch(`/api/admin/markets/${market.id}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome }),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error?.message ?? "Resolution failed");
      }
      return res.json();
    },
    onSuccess: () => {
      setConfirming(null);
      router.refresh();
    },
  });

  return (
    <div className="px-5 py-4 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/markets/${market.slug}`}
          className="font-medium text-sm flex-1 hover:text-accent-soft"
        >
          {market.question}
        </Link>
        <Badge variant={market.status === "DISPUTED" ? "negative" : "default"}>
          {market.status}
        </Badge>
      </div>
      <p className="text-xs text-muted">
        closed {new Date(market.closesAt).toLocaleDateString()} ·{" "}
        {formatCompact(market.volume)} volume
      </p>
      {confirming ? (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted">
            Resolve as <strong className="text-foreground">{confirming}</strong>? This
            pays out all positions and cannot be undone.
          </span>
          <Button
            size="sm"
            variant="accent"
            disabled={resolve.isPending}
            onClick={() => resolve.mutate(confirming)}
          >
            {resolve.isPending ? "Resolving..." : "Confirm"}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(null)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button size="sm" variant="yes" onClick={() => setConfirming("YES")}>
            Resolve YES
          </Button>
          <Button size="sm" variant="no" onClick={() => setConfirming("NO")}>
            Resolve NO
          </Button>
          <Button size="sm" variant="outline" onClick={() => setConfirming("INVALID")}>
            Invalid
          </Button>
        </div>
      )}
      {resolve.error && <p className="text-xs text-negative">{resolve.error.message}</p>}
    </div>
  );
}
