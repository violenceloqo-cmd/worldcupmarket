import { NextResponse } from "next/server";
import { signIn } from "@/lib/auth/config";
import { createBridgeToken, syncSupabaseGoogleUser } from "@/lib/auth/supabase-bridge";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next");
  const next = nextParam?.startsWith("/") ? nextParam : "/portfolio";

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=missing_code", request.url));
  }

  const supabase = await createClient();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    console.error("Supabase code exchange failed:", exchangeError.message);
    return NextResponse.redirect(new URL("/login?error=oauth", request.url));
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    console.error("Supabase user fetch failed:", userError?.message);
    return NextResponse.redirect(new URL("/login?error=oauth", request.url));
  }

  try {
    const prismaUser = await syncSupabaseGoogleUser(user);
    await supabase.auth.signOut();

    const redirectUrl = await signIn("supabase-bridge", {
      token: createBridgeToken(prismaUser.id),
      redirectTo: next,
      redirect: false,
    });

    return NextResponse.redirect(new URL(redirectUrl, request.url));
  } catch (err) {
    console.error("Supabase → NextAuth bridge failed:", err);
    return NextResponse.redirect(new URL("/login?error=bridge", request.url));
  }
}
