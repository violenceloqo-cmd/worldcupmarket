import { NextRequest } from "next/server";
import { getLeaderboard } from "@/lib/markets/queries";
import { errorResponse } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  try {
    const sort = (req.nextUrl.searchParams.get("sort") ?? "pnl") as
      | "pnl"
      | "volume"
      | "accuracy";
    const leaders = await getLeaderboard(sort);
    return Response.json({ leaders });
  } catch (e) {
    return errorResponse(e);
  }
}
