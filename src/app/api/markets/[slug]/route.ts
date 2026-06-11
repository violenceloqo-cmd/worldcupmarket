import { getMarketBySlug, marketProbability } from "@/lib/markets/queries";
import { errorResponse } from "@/lib/auth/rbac";
import { getAuthSession } from "@/lib/auth/config";
import { prisma } from "@/lib/db/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const market = await getMarketBySlug(slug);
    if (!market) {
      return Response.json(
        { error: { code: "NOT_FOUND", message: "Market not found" } },
        { status: 404 }
      );
    }

    const session = await getAuthSession();
    const positions = session?.user?.id
      ? await prisma.position.findMany({
          where: { marketId: market.id, userId: session.user.id },
        })
      : [];

    return Response.json({
      market: { ...market, yesPrice: marketProbability(market) },
      positions,
    });
  } catch (e) {
    return errorResponse(e);
  }
}
