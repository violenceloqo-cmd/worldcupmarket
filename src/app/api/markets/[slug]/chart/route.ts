import { NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { errorResponse } from "@/lib/auth/rbac";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const days = Math.min(parseInt(req.nextUrl.searchParams.get("days") ?? "30"), 90);

    const market = await prisma.market.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!market) {
      return Response.json(
        { error: { code: "NOT_FOUND", message: "Market not found" } },
        { status: 404 }
      );
    }

    const snapshots = await prisma.priceSnapshot.findMany({
      where: {
        marketId: market.id,
        timestamp: { gte: new Date(Date.now() - days * 86_400_000) },
      },
      orderBy: { timestamp: "asc" },
      select: { yesPrice: true, noPrice: true, volume24h: true, timestamp: true },
    });

    return Response.json({ snapshots });
  } catch (e) {
    return errorResponse(e);
  }
}
