import { getAuthSession } from "@/lib/auth/config";
import type { UserRole } from "@prisma/client";

export async function requireUser() {
  const session = await getAuthSession();
  if (!session?.user?.id) throw new ApiError(401, "UNAUTHENTICATED", "Sign in required");
  return session.user;
}

export async function requireRole(...roles: UserRole[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    throw new ApiError(403, "FORBIDDEN", "Insufficient permissions");
  }
  return user;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
  }
}

export function errorResponse(e: unknown) {
  if (e instanceof ApiError) {
    return Response.json(
      { error: { code: e.code, message: e.message } },
      { status: e.status }
    );
  }
  console.error(e);
  return Response.json(
    { error: { code: "INTERNAL", message: "Something went wrong" } },
    { status: 500 }
  );
}
