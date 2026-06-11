import { prisma } from "@/lib/db/prisma";
import type { MarketCategory, MarketStatus, Prisma } from "@prisma/client";

export type MarketSort = "trending" | "volume" | "closing" | "newest" | "liquidity";

export interface MarketFilters {
  category?: MarketCategory;
  status?: MarketStatus;
  sort?: MarketSort;
  search?: string;
  limit?: number;
}

const sortMap: Record<MarketSort, Prisma.MarketOrderByWithRelationInput> = {
  trending: { volume: "desc" },
  volume: { volume: "desc" },
  closing: { closesAt: "asc" },
  newest: { createdAt: "desc" },
  liquidity: { liquidity: "desc" },
};

export async function listMarkets(filters: MarketFilters = {}) {
  const { category, status = "OPEN", sort = "trending", search, limit = 24 } = filters;

  return prisma.market.findMany({
    where: {
      status,
      ...(category ? { category } : {}),
      ...(search
        ? { question: { contains: search, mode: "insensitive" as const } }
        : {}),
    },
    orderBy: sortMap[sort],
    take: limit,
    include: {
      competition: { select: { name: true, slug: true } },
    },
  });
}

export async function getMarketBySlug(slug: string) {
  return prisma.market.findUnique({
    where: { slug },
    include: {
      competition: true,
      createdBy: { select: { username: true, name: true, image: true } },
    },
  });
}

export function marketProbability(market: { yesPool: Prisma.Decimal; noPool: Prisma.Decimal }) {
  const yes = Number(market.yesPool);
  const no = Number(market.noPool);
  if (yes + no === 0) return 0.5;
  return no / (yes + no);
}

export async function getLeaderboard(sort: "pnl" | "volume" | "accuracy" = "pnl", limit = 25) {
  const users = await prisma.user.findMany({
    where: { tradeCount: { gt: 0 } },
    orderBy:
      sort === "volume"
        ? { totalVolume: "desc" }
        : sort === "pnl"
          ? { totalPnl: "desc" }
          : undefined,
    take: sort === "accuracy" ? 200 : limit,
    select: {
      id: true,
      username: true,
      name: true,
      image: true,
      totalPnl: true,
      totalVolume: true,
      winCount: true,
      lossCount: true,
      tradeCount: true,
    },
  });

  if (sort === "accuracy") {
    return users
      .filter((u) => u.winCount + u.lossCount >= 5)
      .sort(
        (a, b) =>
          b.winCount / (b.winCount + b.lossCount) -
          a.winCount / (a.winCount + a.lossCount)
      )
      .slice(0, limit);
  }
  return users;
}
