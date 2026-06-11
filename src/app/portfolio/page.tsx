import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth/config";
import { prisma } from "@/lib/db/prisma";
import { marketProbability } from "@/lib/markets/queries";
import { PortfolioView } from "@/components/portfolio/PortfolioView";

export const metadata = { title: "Portfolio" };

export default async function PortfolioPage() {
  const session = await getAuthSession();
  if (!session?.user?.id) redirect("/login");

  const [user, positions, trades, ledger] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: session.user.id },
      include: { achievements: true, wallets: true },
    }),
    prisma.position.findMany({
      where: { userId: session.user.id },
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
    prisma.trade.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { market: { select: { question: true, slug: true } } },
    }),
    prisma.ledgerEntry.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const enrichedPositions = positions.map((p) => {
    const yesPrice = marketProbability(p.market);
    const current = p.side === "YES" ? yesPrice : 1 - yesPrice;
    const shares = Number(p.shares);
    const value = shares * current;
    const cost = shares * Number(p.avgEntryPrice);
    return {
      id: p.id,
      slug: p.market.slug,
      question: p.market.question,
      side: p.side,
      shares,
      avgEntryPrice: Number(p.avgEntryPrice),
      currentPrice: current,
      currentValue: value,
      unrealizedPnl: value - cost,
      currency: p.market.currency,
      status: p.market.status,
    };
  });

  const positionsValue = enrichedPositions.reduce((s, p) => s + p.currentValue, 0);

  return (
    <PortfolioView
      user={{
        name: user.name ?? user.username ?? "Trader",
        balanceSol: Number(user.balanceSol),
        balanceUsdc: Number(user.balanceUsdc),
        totalPnl: Number(user.totalPnl),
        totalVolume: Number(user.totalVolume),
        winCount: user.winCount,
        lossCount: user.lossCount,
        tradeCount: user.tradeCount,
        preferredCurrency: user.preferredCurrency,
        achievements: user.achievements.map((a) => a.badge),
        hasWallet: user.wallets.length > 0,
      }}
      positionsValue={positionsValue}
      positions={enrichedPositions}
      trades={trades.map((t) => ({
        id: t.id,
        question: t.market.question,
        slug: t.market.slug,
        side: t.side,
        action: t.action,
        shares: Number(t.shares),
        price: Number(t.pricePerShare),
        total: Number(t.totalCost),
        currency: t.currency,
        createdAt: t.createdAt.toISOString(),
      }))}
      ledger={ledger.map((l) => ({
        id: l.id,
        type: l.type,
        currency: l.currency,
        amount: Number(l.amount),
        createdAt: l.createdAt.toISOString(),
      }))}
    />
  );
}
