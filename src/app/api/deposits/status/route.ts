import { NextRequest } from "next/server";
import { requireUser, errorResponse } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const id = req.nextUrl.searchParams.get("id");

    if (id) {
      const deposit = await prisma.deposit.findFirst({
        where: { id, userId: user.id },
      });
      return Response.json({ deposit });
    }

    const deposits = await prisma.deposit.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
    return Response.json({ deposits });
  } catch (e) {
    return errorResponse(e);
  }
}
