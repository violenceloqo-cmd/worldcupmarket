import { requireRole, errorResponse } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  try {
    await requireRole("ADMIN");

    const dayAgo = new Date(Date.now() - 86_400_000);

    const [marketCount, openMarkets, userCount, activeUsers, dailyTrades, openInterest, stats] =
      await Promise.all([
        prisma.market.count(),
        prisma.market.count({ where: { status: "OPEN" } }),
        prisma.user.count(),
        prisma.trade.groupBy({
          by: ["userId"],
          where: { createdAt: { gte: dayAgo } },
        }),
        prisma.trade.aggregate({
          where: { createdAt: { gte: dayAgo } },
          _sum: { totalCost: true, fee: true },
          _count: true,
        }),
        prisma.market.aggregate({
          where: { status: "OPEN" },
          _sum: { openInterest: true },
        }),
        prisma.platformStats.findMany({
          orderBy: { date: "desc" },
          take: 14,
        }),
      ]);

    return Response.json({
      kpis: {
        marketCount,
        openMarkets,
        userCount,
        activeUsers24h: activeUsers.length,
        dailyVolume: dailyTrades._sum.totalCost ?? 0,
        dailyRevenue: dailyTrades._sum.fee ?? 0,
        dailyTrades: dailyTrades._count,
        openInterest: openInterest._sum.openInterest ?? 0,
      },
      history: stats.reverse(),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
