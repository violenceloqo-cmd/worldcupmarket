import { redirect } from "next/navigation";
import { signIn } from "@/lib/auth/config";
import { createBridgeToken, syncSupabaseGoogleUser } from "@/lib/auth/supabase-bridge";
import { createClient } from "@/lib/supabase/server";

export default async function AuthCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; next?: string }>;
}) {
  const params = await searchParams;
  const code = params.code;
  const next = params.next?.startsWith("/") ? params.next : "/portfolio";

  if (!code) redirect("/login?error=missing_code");

  const supabase = await createClient();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    console.error("Supabase code exchange failed:", exchangeError.message);
    redirect("/login?error=oauth");
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    console.error("Supabase user fetch failed:", userError?.message);
    redirect("/login?error=oauth");
  }

  try {
    const prismaUser = await syncSupabaseGoogleUser(user);
    await supabase.auth.signOut();

    await signIn("supabase-bridge", {
      token: createBridgeToken(prismaUser.id),
      redirectTo: next,
    });
  } catch (err) {
    console.error("Supabase → NextAuth bridge failed:", err);
    redirect("/login?error=bridge");
  }

  redirect("/login?error=bridge");
}
