import { prisma } from "@/lib/db/prisma";
import { errorResponse } from "@/lib/auth/rbac";

export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });
  }
  try {
    const { count } = await prisma.market.updateMany({
      where: { status: "OPEN", closesAt: { lt: new Date() } },
      data: { status: "CLOSED" },
    });
    return Response.json({ closed: count });
  } catch (e) {
    return errorResponse(e);
  }
}
