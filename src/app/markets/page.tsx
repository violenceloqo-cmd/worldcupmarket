import { listMarkets, marketProbability, type MarketSort } from "@/lib/markets/queries";
import { MarketCard } from "@/components/markets/MarketCard";
import { CategoryFilter } from "@/components/markets/CategoryFilter";
import type { MarketCategory } from "@prisma/client";

export const metadata = { title: "Markets" };
export const revalidate = 30;

export default async function MarketsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const markets = await listMarkets({
    category: sp.category as MarketCategory | undefined,
    sort: (sp.sort as MarketSort) ?? "trending",
    search: sp.q,
    limit: 48,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6">Markets</h1>
      <CategoryFilter active={sp.category} sort={sp.sort} />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {markets.map((m) => (
          <MarketCard
            key={m.slug}
            market={{
              slug: m.slug,
              question: m.question,
              category: m.category,
              yesPrice: marketProbability(m),
              volume: Number(m.volume),
              liquidity: Number(m.liquidity),
              closesAt: m.closesAt,
              currency: m.currency,
            }}
          />
        ))}
        {markets.length === 0 && (
          <p className="col-span-full py-16 text-center text-muted">
            No markets match these filters.
          </p>
        )}
      </div>
    </div>
  );
}
