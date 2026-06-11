import { prisma } from "@/lib/db/prisma";
import { requireUser, errorResponse, ApiError } from "@/lib/auth/rbac";
import { commentSchema } from "@/lib/validations";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const market = await prisma.market.findUnique({ where: { slug }, select: { id: true } });
    if (!market) throw new ApiError(404, "NOT_FOUND", "Market not found");

    const comments = await prisma.comment.findMany({
      where: { marketId: market.id, parentId: null },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        user: { select: { username: true, name: true, image: true } },
        replies: {
          include: { user: { select: { username: true, name: true, image: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    return Response.json({ comments });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await requireUser();
    const { slug } = await params;
    const body = commentSchema.parse(await req.json());

    const market = await prisma.market.findUnique({ where: { slug }, select: { id: true } });
    if (!market) throw new ApiError(404, "NOT_FOUND", "Market not found");

    const comment = await prisma.comment.create({
      data: {
        marketId: market.id,
        userId: user.id,
        body: body.body,
        parentId: body.parentId,
      },
      include: { user: { select: { username: true, name: true, image: true } } },
    });
    return Response.json({ comment }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
