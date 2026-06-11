import { Prisma, type MarketOutcome } from "@prisma/client";
import Decimal from "decimal.js";
import { prisma } from "@/lib/db/prisma";
import { ApiError } from "@/lib/auth/rbac";

/**
 * Resolve a market: winning shares pay 1.0 each, losing shares pay 0.
 * INVALID refunds all positions at their average entry price.
 */
export async function resolveMarket(marketId: string, outcome: MarketOutcome, adminId: string) {
  return prisma.$transaction(
    async (tx) => {
      const market = await tx.market.findUniqueOrThrow({ where: { id: marketId } });
      if (market.status !== "CLOSED" && market.status !== "OPEN" && market.status !== "DISPUTED") {
        throw new ApiError(400, "INVALID_STATE", "Market cannot be resolved from this state");
      }

      const positions = await tx.position.findMany({ where: { marketId } });

      for (const pos of positions) {
        const shares = new Decimal(pos.shares.toString());
        let payout = new Decimal(0);

        if (outcome === "INVALID") {
          payout = shares.mul(pos.avgEntryPrice.toString());
        } else if (pos.side === outcome) {
          payout = shares;
        }

        const won = outcome !== "INVALID" && pos.side === outcome;
        const cost = shares.mul(pos.avgEntryPrice.toString());
        const pnl = payout.sub(cost);

        const field = market.currency === "SOL" ? "balanceSol" : "balanceUsdc";

        const user = await tx.user.update({
          where: { id: pos.userId },
          data: {
            [field]: { increment: payout.toNumber() },
            totalPnl: { increment: outcome === "INVALID" ? 0 : pnl.toNumber() },
            ...(outcome !== "INVALID"
              ? won
                ? { winCount: { increment: 1 } }
                : { lossCount: { increment: 1 } }
              : {}),
          },
        });

        if (payout.gt(0)) {
          await tx.ledgerEntry.create({
            data: {
              userId: pos.userId,
              type: "RESOLUTION_PAYOUT",
              currency: market.currency,
              amount: payout.toFixed(9),
              balanceAfter: user[field].toString(),
              referenceId: marketId,
            },
          });
        }

        await tx.position.delete({ where: { id: pos.id } });
      }

      return tx.market.update({
        where: { id: marketId },
        data: {
          status: outcome === "INVALID" ? "CANCELLED" : "RESOLVED",
          outcome,
          resolvedAt: new Date(),
          approvedById: adminId,
          openInterest: 0,
        },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30_000 }
  );
}
