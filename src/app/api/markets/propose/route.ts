import { requireRole, errorResponse } from "@/lib/auth/rbac";
import { proposalSchema } from "@/lib/validations";
import { prisma } from "@/lib/db/prisma";

export async function POST(req: Request) {
  try {
    const user = await requireRole("TRUSTED_CREATOR", "ADMIN");
    const body = proposalSchema.parse(await req.json());

    const proposal = await prisma.marketProposal.create({
      data: {
        question: body.question,
        description: body.description,
        category: body.category,
        resolutionCriteria: body.resolutionCriteria,
        resolutionSource: body.resolutionSource,
        closesAt: body.closesAt,
        initialLiquidity: body.initialLiquidity,
        currency: body.currency,
        submittedById: user.id,
      },
    });

    return Response.json({ proposal }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
