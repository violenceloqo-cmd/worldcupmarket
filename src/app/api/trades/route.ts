import { NextRequest } from "next/server";
import { tradeSchema } from "@/lib/validations";
import { executeTrade } from "@/lib/markets/trade-service";
import { requireUser, errorResponse } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db/prisma";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = tradeSchema.parse(await req.json());

    const result = await executeTrade({
      userId: user.id,
      marketId: body.marketId,
      side: body.side,
      action: body.action,
      amount: body.amount,
      currency: body.currency,
    });

    return Response.json({ trade: result.trade, quote: result.quote });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const marketId = sp.get("marketId");

    if (marketId) {
      const trades = await prisma.trade.findMany({
        where: { marketId },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { user: { select: { username: true, name: true, image: true } } },
      });
      return Response.json({ trades });
    }

    const user = await requireUser();
    const trades = await prisma.trade.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { market: { select: { question: true, slug: true } } },
    });
    return Response.json({ trades });
  } catch (e) {
    return errorResponse(e);
  }
}
