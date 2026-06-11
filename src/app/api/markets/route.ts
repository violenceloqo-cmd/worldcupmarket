import { NextRequest } from "next/server";
import { listMarkets, marketProbability, type MarketSort } from "@/lib/markets/queries";
import { errorResponse } from "@/lib/auth/rbac";
import type { MarketCategory, MarketStatus } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const markets = await listMarkets({
      category: (sp.get("category") as MarketCategory) ?? undefined,
      status: (sp.get("status") as MarketStatus) ?? undefined,
      sort: (sp.get("sort") as MarketSort) ?? "trending",
      search: sp.get("search") ?? undefined,
      limit: Math.min(parseInt(sp.get("limit") ?? "24"), 100),
    });

    return Response.json({
      markets: markets.map((m) => ({
        ...m,
        yesPrice: marketProbability(m),
      })),
    });
  } catch (e) {
    return errorResponse(e);
  }
}
