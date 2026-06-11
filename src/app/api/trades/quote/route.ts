import { quoteSchema } from "@/lib/validations";
import { prisma } from "@/lib/db/prisma";
import { quoteBuy, quoteSell } from "@/lib/amm/cpmm";
import { errorResponse, ApiError } from "@/lib/auth/rbac";

export async function POST(req: Request) {
  try {
    const body = quoteSchema.parse(await req.json());

    const market = await prisma.market.findUnique({
      where: { id: body.marketId },
      select: { yesPool: true, noPool: true, feeBps: true, status: true, currency: true },
    });
    if (!market) throw new ApiError(404, "NOT_FOUND", "Market not found");
    if (market.status !== "OPEN") throw new ApiError(400, "MARKET_CLOSED", "Market not open");

    const pool = {
      yesPool: market.yesPool.toString(),
      noPool: market.noPool.toString(),
      feeBps: market.feeBps,
    };

    const quote =
      body.action === "BUY"
        ? quoteBuy(pool, body.side, body.amount)
        : quoteSell(pool, body.side, body.amount);

    return Response.json({ quote, currency: market.currency });
  } catch (e) {
    return errorResponse(e);
  }
}
