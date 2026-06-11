import { LogoMark } from "@/components/brand/Logo";
import { LoginButtons } from "@/components/auth/LoginButtons";

export const metadata = { title: "Sign in" };

const AUTH_ERRORS: Record<string, string> = {
  oauth: "Google sign-in was cancelled or failed. Try again.",
  bridge: "We could not finish signing you in. Try again.",
  missing_code: "Sign-in link was invalid. Try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const authError = params.error ? AUTH_ERRORS[params.error] : null;

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="glass-card w-full max-w-sm rounded-2xl p-8 text-center glow-accent">
        <LogoMark className="mx-auto mb-4 h-14 w-14" />
        <h1 className="text-xl font-bold mb-1">Welcome to WorldCup Markets</h1>
        <p className="text-sm text-muted mb-8">
          Sign in to trade football prediction markets with SOL or USDC.
        </p>
        {authError && (
          <p className="mb-4 text-sm text-negative">{authError}</p>
        )}
        <LoginButtons />
        <p className="mt-6 text-xs text-muted leading-relaxed">
          By continuing you agree to our Terms of Service. Real-money trading may not be
          available in your jurisdiction.
        </p>
      </div>
    </div>
  );
}
