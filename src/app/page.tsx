import { Hero } from "@/components/marketing/Hero";
import { LiveTicker } from "@/components/marketing/LiveTicker";
import { MarketSection } from "@/components/marketing/MarketSection";
import { TopTraders } from "@/components/marketing/TopTraders";
import { listMarkets, marketProbability, getLeaderboard } from "@/lib/markets/queries";
import type { MarketCardData } from "@/components/markets/MarketCard";
import type { Market } from "@prisma/client";

export const revalidate = 60;

function toCard(m: Market): MarketCardData {
  return {
    slug: m.slug,
    question: m.question,
    category: m.category,
    yesPrice: marketProbability(m),
    volume: Number(m.volume),
    liquidity: Number(m.liquidity),
    closesAt: m.closesAt,
    currency: m.currency,
  };
}

export default async function HomePage() {
  const [trending, closing, newest, leaders] = await Promise.all([
    listMarkets({ sort: "trending", limit: 8 }),
    listMarkets({ sort: "closing", limit: 4 }),
    listMarkets({ sort: "newest", limit: 4 }),
    getLeaderboard("pnl", 8),
  ]);

  const totalVolume = trending.reduce((s, m) => s + Number(m.volume), 0);

  const tickerItems = trending.slice(0, 10).map((m) => {
    const pct = Math.round(marketProbability(m) * 100);
    return { slug: m.slug, label: m.question, pct, up: pct >= 50 };
  });

  return (
    <>
      <Hero
        stats={{
          volume: totalVolume,
          markets: trending.length + newest.length,
          traders: leaders.length * 150,
        }}
      />
      <LiveTicker items={tickerItems} />
      <MarketSection
        title="Trending Markets"
        subtitle="The questions everyone is trading right now"
        href="/markets?sort=trending"
        accent="accent"
        markets={trending.slice(0, 4).map(toCard)}
      />
      <MarketSection
        title="Most Active"
        subtitle="Deepest liquidity, tightest spreads"
        href="/markets?sort=volume"
        accent="sky"
        markets={trending.slice(4, 8).map(toCard)}
      />
      <MarketSection
        title="Closing Soon"
        subtitle="Last chance to take a position"
        href="/markets?sort=closing"
        accent="positive"
        markets={closing.map(toCard)}
      />
      <MarketSection
        title="New Markets"
        subtitle="Fresh questions, first-mover prices"
        href="/markets?sort=newest"
        accent="violet"
        markets={newest.map(toCard)}
      />
      <TopTraders
        traders={leaders.map((l) => ({
          username: l.username,
          name: l.name,
          totalPnl: Number(l.totalPnl),
          totalVolume: Number(l.totalVolume),
          winCount: l.winCount,
          lossCount: l.lossCount,
        }))}
      />
    </>
  );
}
