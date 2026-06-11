import { requireUser, errorResponse } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db/prisma";
import { marketProbability } from "@/lib/markets/queries";

export async function GET() {
  try {
    const sessionUser = await requireUser();

    const [user, positions] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: sessionUser.id },
        select: {
          balanceSol: true,
          balanceUsdc: true,
          totalPnl: true,
          totalVolume: true,
          winCount: true,
          lossCount: true,
          tradeCount: true,
          preferredCurrency: true,
          achievements: true,
        },
      }),
      prisma.position.findMany({
        where: { userId: sessionUser.id },
        include: {
          market: {
            select: {
              slug: true,
              question: true,
              status: true,
              yesPool: true,
              noPool: true,
              currency: true,
              closesAt: true,
            },
          },
        },
      }),
    ]);

    const enriched = positions.map((p) => {
      const yesPrice = marketProbability(p.market);
      const current = p.side === "YES" ? yesPrice : 1 - yesPrice;
      const shares = Number(p.shares);
      const value = shares * current;
      const cost = shares * Number(p.avgEntryPrice);
      return {
        ...p,
        currentPrice: current,
        currentValue: value,
        unrealizedPnl: value - cost,
      };
    });

    return Response.json({ user, positions: enriched });
  } catch (e) {
    return errorResponse(e);
  }
}
