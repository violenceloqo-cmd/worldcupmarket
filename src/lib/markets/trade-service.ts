import { Prisma, type Currency, type TradeSide } from "@prisma/client";
import Decimal from "decimal.js";
import { prisma } from "@/lib/db/prisma";
import { quoteBuy, quoteSell } from "@/lib/amm/cpmm";
import { ApiError } from "@/lib/auth/rbac";
import { MIN_TRADE_SOL, MIN_TRADE_USDC } from "@/config/site";

interface TradeParams {
  userId: string;
  marketId: string;
  side: TradeSide;
  action: "BUY" | "SELL";
  /** currency amount for BUY, share count for SELL */
  amount: number;
  currency: Currency;
}

const balanceField = (c: Currency): "balanceSol" | "balanceUsdc" =>
  c === "SOL" ? "balanceSol" : "balanceUsdc";

export async function executeTrade(params: TradeParams) {
  const { userId, marketId, side, action, amount, currency } = params;

  const minTrade = currency === "SOL" ? MIN_TRADE_SOL : MIN_TRADE_USDC;
  if (action === "BUY" && amount < minTrade) {
    throw new ApiError(400, "MIN_TRADE", `Minimum trade is ${minTrade} ${currency}`);
  }

  return prisma.$transaction(
    async (tx) => {
      // Row lock prevents concurrent pool corruption
      const [market] = await tx.$queryRaw<
        { id: string; yesPool: Prisma.Decimal; noPool: Prisma.Decimal; feeBps: number; status: string; closesAt: Date; currency: Currency }[]
      >`SELECT id, "yesPool", "noPool", "feeBps", status, "closesAt", currency FROM "Market" WHERE id = ${marketId} FOR UPDATE`;

      if (!market) throw new ApiError(404, "NOT_FOUND", "Market not found");
      if (market.status !== "OPEN") throw new ApiError(400, "MARKET_CLOSED", "Market is not open for trading");
      if (market.closesAt < new Date()) throw new ApiError(400, "MARKET_CLOSED", "Market has closed");
      if (market.currency !== currency) {
        throw new ApiError(400, "WRONG_CURRENCY", `This market trades in ${market.currency}`);
      }

      const pool = {
        yesPool: market.yesPool.toString(),
        noPool: market.noPool.toString(),
        feeBps: market.feeBps,
      };

      const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      const bf = balanceField(currency);

      if (action === "BUY") {
        const quote = quoteBuy(pool, side, amount);
        const cost = new Decimal(quote.total);

        if (new Decimal(user[bf].toString()).lt(cost)) {
          throw new ApiError(400, "INSUFFICIENT_BALANCE", "Insufficient balance");
        }

        const updatedUser = await tx.user.update({
          where: { id: userId },
          data: {
            [bf]: { decrement: cost.toNumber() },
            totalVolume: { increment: cost.toNumber() },
            tradeCount: { increment: 1 },
          },
        });

        await tx.market.update({
          where: { id: marketId },
          data: {
            yesPool: quote.newYesPool,
            noPool: quote.newNoPool,
            volume: { increment: cost.toNumber() },
            openInterest: { increment: cost.toNumber() },
          },
        });

        const trade = await tx.trade.create({
          data: {
            marketId,
            userId,
            side,
            action: "BUY",
            currency,
            shares: quote.shares,
            pricePerShare: quote.avgPrice,
            totalCost: quote.total,
            fee: quote.fee,
          },
        });

        const existing = await tx.position.findUnique({
          where: { marketId_userId_side: { marketId, userId, side } },
        });
        if (existing) {
          const oldShares = new Decimal(existing.shares.toString());
          const newShares = oldShares.add(quote.shares);
          const newAvg = oldShares
            .mul(existing.avgEntryPrice.toString())
            .add(new Decimal(quote.shares).mul(quote.avgPrice))
            .div(newShares);
          await tx.position.update({
            where: { id: existing.id },
            data: { shares: newShares.toFixed(6), avgEntryPrice: newAvg.toFixed(6) },
          });
        } else {
          await tx.position.create({
            data: { marketId, userId, side, shares: quote.shares, avgEntryPrice: quote.avgPrice },
          });
        }

        await tx.ledgerEntry.create({
          data: {
            userId,
            type: "TRADE_DEBIT",
            currency,
            amount: cost.neg().toFixed(9),
            balanceAfter: updatedUser[bf].toString(),
            referenceId: trade.id,
          },
        });

        await snapshotPrice(tx, marketId, quote.newYesPool, quote.newNoPool);
        return { trade, quote };
      }

      // SELL
      const position = await tx.position.findUnique({
        where: { marketId_userId_side: { marketId, userId, side } },
      });
      if (!position || new Decimal(position.shares.toString()).lt(amount)) {
        throw new ApiError(400, "INSUFFICIENT_SHARES", "Not enough shares to sell");
      }

      const quote = quoteSell(pool, side, amount);
      const payout = new Decimal(quote.total);

      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          [bf]: { increment: payout.toNumber() },
          totalVolume: { increment: payout.toNumber() },
          tradeCount: { increment: 1 },
        },
      });

      await tx.market.update({
        where: { id: marketId },
        data: {
          yesPool: quote.newYesPool,
          noPool: quote.newNoPool,
          volume: { increment: payout.toNumber() },
          openInterest: { decrement: Math.min(payout.toNumber(), 0) },
        },
      });

      const trade = await tx.trade.create({
        data: {
          marketId,
          userId,
          side,
          action: "SELL",
          currency,
          shares: quote.shares,
          pricePerShare: quote.avgPrice,
          totalCost: quote.total,
          fee: quote.fee,
        },
      });

      const remaining = new Decimal(position.shares.toString()).sub(amount);
      const realizedPnl = payout.sub(
        new Decimal(amount).mul(position.avgEntryPrice.toString())
      );
      if (remaining.lte(0.000001)) {
        await tx.position.delete({ where: { id: position.id } });
      } else {
        await tx.position.update({
          where: { id: position.id },
          data: {
            shares: remaining.toFixed(6),
            realizedPnl: { increment: realizedPnl.toNumber() },
          },
        });
      }

      await tx.user.update({
        where: { id: userId },
        data: { totalPnl: { increment: realizedPnl.toNumber() } },
      });

      await tx.ledgerEntry.create({
        data: {
          userId,
          type: "TRADE_CREDIT",
          currency,
          amount: payout.toFixed(9),
          balanceAfter: updatedUser[bf].toString(),
          referenceId: trade.id,
        },
      });

      await snapshotPrice(tx, marketId, quote.newYesPool, quote.newNoPool);
      return { trade, quote };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 15_000 }
  );
}

async function snapshotPrice(
  tx: Prisma.TransactionClient,
  marketId: string,
  yesPool: string,
  noPool: string
) {
  const yes = new Decimal(yesPool);
  const no = new Decimal(noPool);
  const yesPrice = no.div(yes.add(no));
  await tx.priceSnapshot.create({
    data: {
      marketId,
      yesPrice: yesPrice.toFixed(6),
      noPrice: new Decimal(1).sub(yesPrice).toFixed(6),
    },
  });
}
