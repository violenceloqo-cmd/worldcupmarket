import { z } from "zod";
import { randomBytes } from "crypto";
import { requireUser, errorResponse } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db/prisma";

const schema = z.object({ currency: z.enum(["SOL", "USDC"]) });

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const { currency } = schema.parse(await req.json());

    const memo = `wcm-${user.id.slice(-6)}-${randomBytes(4).toString("hex")}`;

    const deposit = await prisma.deposit.create({
      data: { userId: user.id, currency, amount: 0, memo },
    });

    return Response.json({
      deposit: {
        id: deposit.id,
        memo,
        currency,
        escrowAddress: process.env.ESCROW_WALLET_ADDRESS ?? null,
      },
      instructions: `Send ${currency} to the escrow address with memo "${memo}" attached. Funds are credited within ~1 minute of confirmation.`,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
