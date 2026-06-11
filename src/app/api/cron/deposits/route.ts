import { processPendingDeposits } from "@/lib/solana/deposits";
import { errorResponse } from "@/lib/auth/rbac";

export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });
  }
  try {
    const credited = await processPendingDeposits();
    return Response.json({ credited });
  } catch (e) {
    return errorResponse(e);
  }
}
