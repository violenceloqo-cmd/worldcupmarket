import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import Decimal from "decimal.js";
import { prisma } from "@/lib/db/prisma";
import { getConnection, getEscrowAddress, USDC_MINT } from "./client";

/**
 * Scan recent escrow transactions and credit any pending deposits whose memo
 * matches. Idempotent: a signature is processed at most once (unique column).
 */
export async function processPendingDeposits(): Promise<number> {
  const pending = await prisma.deposit.findMany({
    where: { status: "PENDING" },
  });
  if (pending.length === 0) return 0;

  const conn = getConnection();
  const escrow = getEscrowAddress();
  const signatures = await conn.getSignaturesForAddress(escrow, { limit: 100 });

  let credited = 0;

  for (const sigInfo of signatures) {
    if (sigInfo.err) continue;
    const memo = sigInfo.memo?.replace(/^\[\d+\]\s*/, "");
    if (!memo) continue;

    const deposit = pending.find((d) => d.memo === memo);
    if (!deposit) continue;

    const alreadyProcessed = await prisma.deposit.findUnique({
      where: { signature: sigInfo.signature },
    });
    if (alreadyProcessed) continue;

    const tx = await conn.getParsedTransaction(sigInfo.signature, {
      maxSupportedTransactionVersion: 0,
    });
    if (!tx?.meta) continue;

    let amount: Decimal | null = null;

    if (deposit.currency === "SOL") {
      const keys = tx.transaction.message.accountKeys;
      const escrowIdx = keys.findIndex((k) => k.pubkey.equals(escrow));
      if (escrowIdx >= 0) {
        const delta = tx.meta.postBalances[escrowIdx] - tx.meta.preBalances[escrowIdx];
        if (delta > 0) amount = new Decimal(delta).div(LAMPORTS_PER_SOL);
      }
    } else {
      const post = tx.meta.postTokenBalances?.find(
        (b) => b.mint === USDC_MINT.toBase58() && b.owner === escrow.toBase58()
      );
      const pre = tx.meta.preTokenBalances?.find(
        (b) => b.mint === USDC_MINT.toBase58() && b.owner === escrow.toBase58()
      );
      const postAmt = new Decimal(post?.uiTokenAmount.uiAmountString ?? 0);
      const preAmt = new Decimal(pre?.uiTokenAmount.uiAmountString ?? 0);
      const delta = postAmt.sub(preAmt);
      if (delta.gt(0)) amount = delta;
    }

    if (!amount || amount.lte(0)) continue;

    await prisma.$transaction(async (txn) => {
      await txn.deposit.update({
        where: { id: deposit.id },
        data: {
          status: "CONFIRMED",
          signature: sigInfo.signature,
          amount: amount!.toFixed(9),
          detectedAt: new Date(),
        },
      });
      const field = deposit.currency === "SOL" ? "balanceSol" : "balanceUsdc";
      const user = await txn.user.update({
        where: { id: deposit.userId },
        data: { [field]: { increment: amount!.toNumber() } },
      });
      await txn.ledgerEntry.create({
        data: {
          userId: deposit.userId,
          type: "DEPOSIT",
          currency: deposit.currency,
          amount: amount!.toFixed(9),
          balanceAfter: user[field].toString(),
          referenceId: deposit.id,
          solanaSignature: sigInfo.signature,
        },
      });
    });
    credited++;
  }

  return credited;
}
