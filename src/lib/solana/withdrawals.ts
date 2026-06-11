import {
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import {
  createTransferInstruction,
  getAssociatedTokenAddress,
  getOrCreateAssociatedTokenAccount,
} from "@solana/spl-token";
import Decimal from "decimal.js";
import { prisma } from "@/lib/db/prisma";
import { getConnection, getEscrowKeypair, USDC_MINT } from "./client";
import { ApiError } from "@/lib/auth/rbac";

/** Withdrawals above this require manual admin processing. */
const AUTO_PROCESS_LIMIT = { SOL: 10, USDC: 1_000 };

export async function requestWithdrawal(params: {
  userId: string;
  currency: "SOL" | "USDC";
  amount: number;
  destinationWallet: string;
}) {
  const { userId, currency, amount, destinationWallet } = params;

  const withdrawal = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const field = currency === "SOL" ? "balanceSol" : "balanceUsdc";
    if (new Decimal(user[field].toString()).lt(amount)) {
      throw new ApiError(400, "INSUFFICIENT_BALANCE", "Insufficient balance");
    }

    const updated = await tx.user.update({
      where: { id: userId },
      data: { [field]: { decrement: amount } },
    });

    const w = await tx.withdrawal.create({
      data: { userId, currency, amount: new Decimal(amount).toFixed(9), destinationWallet },
    });

    await tx.ledgerEntry.create({
      data: {
        userId,
        type: "WITHDRAWAL",
        currency,
        amount: new Decimal(amount).neg().toFixed(9),
        balanceAfter: updated[field].toString(),
        referenceId: w.id,
      },
    });

    return w;
  });

  if (amount <= AUTO_PROCESS_LIMIT[currency]) {
    try {
      await processWithdrawal(withdrawal.id);
    } catch (e) {
      // Stays PENDING for admin retry; funds already debited.
      console.error("Auto-withdrawal failed, queued for admin:", e);
    }
  }

  return prisma.withdrawal.findUniqueOrThrow({ where: { id: withdrawal.id } });
}

export async function processWithdrawal(withdrawalId: string) {
  const withdrawal = await prisma.withdrawal.findUniqueOrThrow({
    where: { id: withdrawalId },
  });
  if (withdrawal.status !== "PENDING") {
    throw new ApiError(400, "INVALID_STATE", "Withdrawal is not pending");
  }

  const conn = getConnection();
  const escrow = getEscrowKeypair();
  const destination = new PublicKey(withdrawal.destinationWallet);
  const amount = new Decimal(withdrawal.amount.toString());

  let signature: string;

  if (withdrawal.currency === "SOL") {
    const tx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: escrow.publicKey,
        toPubkey: destination,
        lamports: amount.mul(LAMPORTS_PER_SOL).toNumber(),
      })
    );
    signature = await sendAndConfirmTransaction(conn, tx, [escrow]);
  } else {
    const sourceAta = await getAssociatedTokenAddress(USDC_MINT, escrow.publicKey);
    const destAta = await getOrCreateAssociatedTokenAccount(
      conn,
      escrow,
      USDC_MINT,
      destination
    );
    const tx = new Transaction().add(
      createTransferInstruction(
        sourceAta,
        destAta.address,
        escrow.publicKey,
        amount.mul(1_000_000).toNumber() // USDC has 6 decimals
      )
    );
    signature = await sendAndConfirmTransaction(conn, tx, [escrow]);
  }

  return prisma.withdrawal.update({
    where: { id: withdrawalId },
    data: { status: "CONFIRMED", signature, processedAt: new Date() },
  });
}
