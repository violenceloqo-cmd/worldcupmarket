import { createHmac, timingSafeEqual } from "crypto";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { prisma } from "@/lib/db/prisma";
import type { User } from "@prisma/client";

const BRIDGE_TTL_MS = 60_000;

function bridgeSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is required for Supabase auth bridge");
  return secret;
}

export function createBridgeToken(userId: string): string {
  const exp = Date.now() + BRIDGE_TTL_MS;
  const payload = `${userId}:${exp}`;
  const sig = createHmac("sha256", bridgeSecret()).update(payload).digest("hex");
  return Buffer.from(`${payload}:${sig}`).toString("base64url");
}

export function verifyBridgeToken(token: string): string | null {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const [userId, expStr, sig] = decoded.split(":");
    if (!userId || !expStr || !sig) return null;

    const exp = Number(expStr);
    if (!Number.isFinite(exp) || Date.now() > exp) return null;

    const expected = createHmac("sha256", bridgeSecret())
      .update(`${userId}:${expStr}`)
      .digest("hex");

    const sigBuf = Buffer.from(sig, "hex");
    const expectedBuf = Buffer.from(expected, "hex");
    if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    return userId;
  } catch {
    return null;
  }
}

export async function syncSupabaseGoogleUser(supabaseUser: SupabaseUser): Promise<User> {
  const email = supabaseUser.email;
  if (!email) throw new Error("Google sign-in did not return an email");

  const googleIdentity = supabaseUser.identities?.find((i) => i.provider === "google");
  const providerAccountId = googleIdentity?.id ?? supabaseUser.id;

  const linkedAccount = await prisma.account.findUnique({
    where: {
      provider_providerAccountId: { provider: "google", providerAccountId },
    },
    include: { user: true },
  });
  if (linkedAccount) return linkedAccount.user;

  const metadata = supabaseUser.user_metadata ?? {};
  const name =
    (metadata.full_name as string | undefined) ??
    (metadata.name as string | undefined) ??
    email.split("@")[0];
  const image =
    (metadata.avatar_url as string | undefined) ??
    (metadata.picture as string | undefined) ??
    null;

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    await prisma.account.create({
      data: {
        userId: existingUser.id,
        type: "oauth",
        provider: "google",
        providerAccountId,
      },
    });
    return existingUser;
  }

  const baseUsername = `user_${providerAccountId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toLowerCase()}`;
  let username = baseUsername;
  for (let i = 0; i < 5; i++) {
    const taken = await prisma.user.findUnique({ where: { username } });
    if (!taken) break;
    username = `${baseUsername}_${Math.random().toString(36).slice(2, 6)}`;
  }

  return prisma.user.create({
    data: {
      email,
      emailVerified: supabaseUser.email_confirmed_at
        ? new Date(supabaseUser.email_confirmed_at)
        : new Date(),
      name,
      image,
      username,
      accounts: {
        create: {
          type: "oauth",
          provider: "google",
          providerAccountId,
        },
      },
    },
  });
}
