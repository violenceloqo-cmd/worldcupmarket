import NextAuth, { type Session } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { headers } from "next/headers";
import { getToken } from "next-auth/jwt";
import { prisma } from "@/lib/db/prisma";
import { verifyBridgeToken } from "@/lib/auth/supabase-bridge";
import { verifyWalletSignature } from "@/lib/solana/verify";
import type { UserRole } from "@prisma/client";

const authSecret = process.env.AUTH_SECRET;

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      username?: string | null;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  secret: authSecret,
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      id: "supabase-bridge",
      name: "Supabase Google",
      credentials: {
        token: { label: "Bridge Token", type: "text" },
      },
      async authorize(credentials) {
        const token = (credentials as Record<string, string> | undefined)?.token;
        if (!token) return null;

        const userId = verifyBridgeToken(token);
        if (!userId) return null;

        return prisma.user.findUnique({ where: { id: userId } });
      },
    }),
    Credentials({
      id: "solana",
      name: "Solana Wallet",
      credentials: {
        publicKey: { label: "Public Key", type: "text" },
        signature: { label: "Signature", type: "text" },
        message: { label: "Message", type: "text" },
      },
      async authorize(credentials) {
        const { publicKey, signature, message } = credentials as Record<string, string>;
        if (!publicKey || !signature || !message) return null;

        const valid = verifyWalletSignature(publicKey, message, signature);
        if (!valid) return null;

        const wallet = await prisma.wallet.findUnique({
          where: { publicKey },
          include: { user: true },
        });

        if (wallet) return wallet.user;

        const user = await prisma.user.create({
          data: {
            name: `${publicKey.slice(0, 4)}...${publicKey.slice(-4)}`,
            username: `sol_${publicKey.slice(0, 8).toLowerCase()}`,
            wallets: { create: { publicKey, isPrimary: true } },
          },
        });
        return user;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { role: true, username: true },
        });
        token.role = dbUser?.role ?? "USER";
        token.username = dbUser?.username;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as UserRole;
        session.user.username = token.username as string | null;
      }
      return session;
    },
  },
});

function sessionFromToken(token: Record<string, unknown> | null): Session | null {
  if (!token?.id) return null;
  return {
    user: {
      id: token.id as string,
      role: (token.role as UserRole) ?? "USER",
      username: (token.username as string | null | undefined) ?? null,
      name: (token.name as string | null | undefined) ?? null,
      email: (token.email as string | null | undefined) ?? null,
      image: (token.picture as string | null | undefined) ?? null,
    },
    expires: token.exp
      ? new Date((token.exp as number) * 1000).toISOString()
      : new Date(Date.now() + 30 * 86_400_000).toISOString(),
  };
}

/** Prefer this over auth() in server components and route handlers. */
export async function getAuthSession(): Promise<Session | null> {
  if (!authSecret) return null;
  const token = await getToken({
    req: { headers: await headers() },
    secret: authSecret,
    secureCookie: process.env.NODE_ENV === "production",
  });
  return sessionFromToken(token);
}
