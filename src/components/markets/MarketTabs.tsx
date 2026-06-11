"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Discussion } from "./Discussion";
import { formatCompact } from "@/lib/utils";

interface TradeRow {
  id: string;
  username: string;
  side: "YES" | "NO";
  action: "BUY" | "SELL";
  shares: number;
  price: number;
  total: number;
  createdAt: string;
}

interface HolderRow {
  id: string;
  username: string;
  side: "YES" | "NO";
  shares: number;
  avgPrice: number;
}

export function MarketTabs({
  market,
  trades,
  holders,
}: {
  market: {
    slug: string;
    description: string;
    resolutionCriteria: string;
    resolutionSource: string;
    closesAt: string;
    currency: string;
  };
  trades: TradeRow[];
  holders: HolderRow[];
}) {
  return (
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="discussion">Discussion</TabsTrigger>
        <TabsTrigger value="holders">Holders</TabsTrigger>
        <TabsTrigger value="history">Trade History</TabsTrigger>
        <TabsTrigger value="rules">Resolution Rules</TabsTrigger>
      </TabsList>

      <TabsContent value="overview">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-line">
            {market.description}
          </p>
        </div>
      </TabsContent>

      <TabsContent value="discussion">
        <Discussion slug={market.slug} />
      </TabsContent>

      <TabsContent value="holders">
        <div className="rounded-xl border border-border bg-surface divide-y divide-border">
          {holders.length === 0 && (
            <p className="p-5 text-sm text-muted">No holders yet.</p>
          )}
          {holders.map((h) => (
            <div key={h.id} className="flex items-center gap-3 px-5 py-3 text-sm">
              <span className="flex-1 font-medium truncate">@{h.username}</span>
              <span
                className={`font-semibold ${h.side === "YES" ? "text-positive" : "text-negative"}`}
              >
                {h.side}
              </span>
              <span className="font-mono text-muted w-24 text-right">
                {formatCompact(h.shares)} shares
              </span>
              <span className="font-mono text-muted w-16 text-right hidden sm:block">
                @{(h.avgPrice * 100).toFixed(0)}¢
              </span>
            </div>
          ))}
        </div>
      </TabsContent>

      <TabsContent value="history">
        <div className="rounded-xl border border-border bg-surface divide-y divide-border">
          {trades.length === 0 && (
            <p className="p-5 text-sm text-muted">No trades yet. Be the first.</p>
          )}
          {trades.map((t) => (
            <div key={t.id} className="flex items-center gap-3 px-5 py-3 text-sm">
              <span className="flex-1 font-medium truncate">@{t.username}</span>
              <span className={t.action === "BUY" ? "text-positive" : "text-negative"}>
                {t.action.toLowerCase()}s
              </span>
              <span
                className={`font-semibold ${t.side === "YES" ? "text-positive" : "text-negative"}`}
              >
                {t.side}
              </span>
              <span className="font-mono text-muted hidden sm:block">
                {formatCompact(t.shares)} @ {(t.price * 100).toFixed(0)}¢
              </span>
              <span className="text-xs text-muted w-20 text-right">
                {new Date(t.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>
          ))}
        </div>
      </TabsContent>

      <TabsContent value="rules">
        <div className="rounded-xl border border-border bg-surface p-5 space-y-4 text-sm">
          <div>
            <h4 className="font-semibold mb-1.5">Resolution criteria</h4>
            <p className="text-foreground/90 leading-relaxed whitespace-pre-line">
              {market.resolutionCriteria}
            </p>
          </div>
          <div>
            <h4 className="font-semibold mb-1.5">Resolution source</h4>
            <a
              href={market.resolutionSource}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline break-all"
            >
              {market.resolutionSource}
            </a>
          </div>
          <div>
            <h4 className="font-semibold mb-1.5">Trading closes</h4>
            <p className="text-muted">
              {new Date(market.closesAt).toLocaleString("en-US", {
                dateStyle: "full",
                timeStyle: "short",
              })}
            </p>
          </div>
          <p className="text-xs text-muted border-t border-border pt-3">
            Winning shares redeem for 1.00 {market.currency} each. Losing shares expire
            worthless. Markets resolved INVALID refund positions at average entry price.
            Disputes may be raised within 48 hours of resolution.
          </p>
        </div>
      </TabsContent>
    </Tabs>
  );
}
