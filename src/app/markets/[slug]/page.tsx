import { notFound } from "next/navigation";
import { Clock, Droplets, BarChart3, CalendarCheck } from "lucide-react";
import { getMarketBySlug, marketProbability } from "@/lib/markets/queries";
import { prisma } from "@/lib/db/prisma";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABELS } from "@/config/categories";
import { TradePanel } from "@/components/trading/TradePanel";
import { ProbabilityChart } from "@/components/charts/ProbabilityChart";
import { VolumeChart } from "@/components/charts/VolumeChart";
import { MarketTabs } from "@/components/markets/MarketTabs";
import { formatCompact, timeRemaining } from "@/lib/utils";

export const revalidate = 15;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const market = await getMarketBySlug(slug);
  return { title: market?.question ?? "Market" };
}

export default async function MarketPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const market = await getMarketBySlug(slug);
  if (!market) notFound();

  const yesPrice = marketProbability(market);
  const pct = Math.round(yesPrice * 100);

  const [trades, holders] = await Promise.all([
    prisma.trade.findMany({
      where: { marketId: market.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { user: { select: { username: true, name: true } } },
    }),
    prisma.position.findMany({
      where: { marketId: market.id },
      orderBy: { shares: "desc" },
      take: 20,
      include: { user: { select: { username: true, name: true } } },
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Badge variant="accent">{CATEGORY_LABELS[market.category]}</Badge>
          {market.competition && <Badge variant="outline">{market.competition.name}</Badge>}
          <Badge variant={market.status === "OPEN" ? "positive" : "default"}>
            {market.status}
          </Badge>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold leading-tight max-w-3xl">
          {market.question}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
          <span className="flex items-center gap-1.5">
            <span className={`text-2xl font-bold font-mono ${pct >= 50 ? "text-positive" : "text-negative"}`}>
              {pct}%
            </span>
            chance
          </span>
          <span className="flex items-center gap-1.5 font-mono">
            <BarChart3 className="h-4 w-4" />
            {formatCompact(Number(market.volume))} {market.currency} vol
          </span>
          <span className="flex items-center gap-1.5 font-mono">
            <Droplets className="h-4 w-4" />
            {formatCompact(Number(market.liquidity))} liq
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            {timeRemaining(market.closesAt)}
          </span>
          <span className="flex items-center gap-1.5">
            <CalendarCheck className="h-4 w-4" />
            Resolves {market.closesAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6 min-w-0">
          <ProbabilityChart slug={market.slug} />
          <VolumeChart slug={market.slug} />
          <MarketTabs
            market={{
              slug: market.slug,
              description: market.description,
              resolutionCriteria: market.resolutionCriteria,
              resolutionSource: market.resolutionSource,
              closesAt: market.closesAt.toISOString(),
              currency: market.currency,
            }}
            trades={trades.map((t) => ({
              id: t.id,
              username: t.user.username ?? t.user.name ?? "anon",
              side: t.side,
              action: t.action,
              shares: Number(t.shares),
              price: Number(t.pricePerShare),
              total: Number(t.totalCost),
              createdAt: t.createdAt.toISOString(),
            }))}
            holders={holders.map((h) => ({
              id: h.id,
              username: h.user.username ?? h.user.name ?? "anon",
              side: h.side,
              shares: Number(h.shares),
              avgPrice: Number(h.avgEntryPrice),
            }))}
          />
        </div>

        <div className="lg:sticky lg:top-20 h-fit">
          <TradePanel
            marketId={market.id}
            currency={market.currency}
            yesPrice={yesPrice}
            status={market.status}
          />
        </div>
      </div>
    </div>
  );
}
