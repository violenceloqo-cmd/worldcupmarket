import { requireRole, errorResponse } from "@/lib/auth/rbac";
import { resolveSchema } from "@/lib/validations";
import { resolveMarket } from "@/lib/markets/resolution";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireRole("ADMIN");
    const { id } = await params;
    const { outcome } = resolveSchema.parse(await req.json());

    const market = await resolveMarket(id, outcome, admin.id);
    return Response.json({ market });
  } catch (e) {
    return errorResponse(e);
  }
}
