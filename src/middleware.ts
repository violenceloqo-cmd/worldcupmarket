import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

const SESSION_COOKIE_PREFIXES = [
  "authjs.session-token",
  "__Secure-authjs.session-token",
  "next-auth.session-token",
  "__Secure-next-auth.session-token",
];

function hasSessionCookie(req: NextRequest) {
  return req.cookies.getAll().some((cookie) =>
    SESSION_COOKIE_PREFIXES.some(
      (prefix) => cookie.name === prefix || cookie.name.startsWith(`${prefix}.`)
    )
  );
}

function clearStaleSessionCookies(req: NextRequest, res: NextResponse) {
  for (const { name } of req.cookies.getAll()) {
    if (
      SESSION_COOKIE_PREFIXES.some(
        (prefix) => name === prefix || name.startsWith(`${prefix}.`)
      )
    ) {
      res.cookies.delete(name);
    }
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const secret = process.env.AUTH_SECRET;
  const secureCookie = process.env.NODE_ENV === "production";

  const token = secret
    ? await getToken({ req, secret, secureCookie })
    : null;
  const staleSession = hasSessionCookie(req) && !token;

  function finish(res: NextResponse) {
    if (staleSession) clearStaleSessionCookies(req, res);
    return res;
  }

  if (pathname.startsWith("/admin")) {
    if (token?.role !== "ADMIN") {
      return finish(NextResponse.redirect(new URL("/login", req.url)));
    }
  }

  if (pathname.startsWith("/create-market")) {
    if (!token || (token.role !== "ADMIN" && token.role !== "TRUSTED_CREATOR")) {
      return finish(NextResponse.redirect(new URL("/login", req.url)));
    }
  }

  if (pathname.startsWith("/portfolio") && !token) {
    return finish(NextResponse.redirect(new URL("/login", req.url)));
  }

  return finish(NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
