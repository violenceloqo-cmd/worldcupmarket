import { requireUser, errorResponse } from "@/lib/auth/rbac";
import { withdrawalSchema } from "@/lib/validations";
import { requestWithdrawal } from "@/lib/solana/withdrawals";
import { prisma } from "@/lib/db/prisma";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = withdrawalSchema.parse(await req.json());
    const withdrawal = await requestWithdrawal({ userId: user.id, ...body });
    return Response.json({ withdrawal });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function GET() {
  try {
    const user = await requireUser();
    const withdrawals = await prisma.withdrawal.findMany({
      where: { userId: user.id },
      orderBy: { requestedAt: "desc" },
      take: 20,
    });
    return Response.json({ withdrawals });
  } catch (e) {
    return errorResponse(e);
  }
}
