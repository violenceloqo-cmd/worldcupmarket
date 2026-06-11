import { z } from "zod";
import { requireRole, errorResponse, ApiError } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db/prisma";
import { slugify } from "@/lib/utils";
import Decimal from "decimal.js";

const schema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
  reviewerNotes: z.string().optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireRole("ADMIN");
    const { id } = await params;
    const { action, reviewerNotes } = schema.parse(await req.json());

    const proposal = await prisma.marketProposal.findUniqueOrThrow({ where: { id } });
    if (proposal.status !== "SUBMITTED") {
      throw new ApiError(400, "INVALID_STATE", "Proposal already reviewed");
    }

    if (action === "REJECT") {
      const updated = await prisma.marketProposal.update({
        where: { id },
        data: { status: "REJECTED", reviewerNotes },
      });
      return Response.json({ proposal: updated });
    }

    // Approve: create the market with seeded 50/50 pools from initial liquidity
    const half = new Decimal(proposal.initialLiquidity.toString()).div(2);
    let slug = slugify(proposal.question);
    const existing = await prisma.market.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now().toString(36)}`;

    const market = await prisma.market.create({
      data: {
        slug,
        question: proposal.question,
        description: proposal.description,
        category: proposal.category,
        status: "OPEN",
        resolutionCriteria: proposal.resolutionCriteria,
        resolutionSource: proposal.resolutionSource,
        closesAt: proposal.closesAt,
        yesPool: half.toFixed(6),
        noPool: half.toFixed(6),
        liquidity: proposal.initialLiquidity,
        currency: proposal.currency,
        createdById: proposal.submittedById,
        approvedById: admin.id,
      },
    });

    await prisma.marketProposal.update({
      where: { id },
      data: { status: "APPROVED", reviewerNotes, marketId: market.id },
    });

    return Response.json({ market });
  } catch (e) {
    return errorResponse(e);
  }
}
