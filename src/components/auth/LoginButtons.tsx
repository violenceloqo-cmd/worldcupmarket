"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import bs58 from "bs58";
import { Button, type ButtonProps } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { buildSignInMessage } from "@/lib/solana/verify";
import { cn } from "@/lib/utils";

interface PhantomProvider {
  isPhantom?: boolean;
  connect: () => Promise<{ publicKey: { toBase58: () => string } }>;
  signMessage: (msg: Uint8Array, encoding: string) => Promise<{ signature: Uint8Array }>;
}

declare global {
  interface Window {
    solana?: PhantomProvider;
  }
}

export function GoogleSignInButton({
  className,
  size = "lg",
  variant = "outline",
  fullWidth = true,
}: {
  className?: string;
  size?: ButtonProps["size"];
  variant?: ButtonProps["variant"];
  fullWidth?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function signInWithGoogle() {
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/portfolio`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (oauthError) setError(oauthError.message);
    } catch {
      setError("Google sign-in is not configured. Check Supabase env vars.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={cn(fullWidth ? "w-full space-y-2" : "inline-flex flex-col items-stretch gap-2")}>
      <Button
        variant={variant}
        size={size}
        className={cn(fullWidth && "w-full", className)}
        disabled={loading}
        onClick={signInWithGoogle}
      >
        {loading ? "Redirecting..." : "Continue with Google"}
      </Button>
      {error && <p className="text-sm text-negative">{error}</p>}
    </div>
  );
}

export function LoginButtons() {
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  async function connectWallet() {
    setError(null);
    const provider = window.solana;
    if (!provider?.isPhantom) {
      setError("No Solana wallet found. Install Phantom to continue.");
      return;
    }
    setConnecting(true);
    try {
      const { publicKey } = await provider.connect();
      const message = buildSignInMessage(crypto.randomUUID());
      const { signature } = await provider.signMessage(
        new TextEncoder().encode(message),
        "utf8"
      );
      await signIn("solana", {
        publicKey: publicKey.toBase58(),
        signature: bs58.encode(signature),
        message,
        callbackUrl: "/portfolio",
      });
    } catch {
      setError("Wallet connection was cancelled.");
    } finally {
      setConnecting(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button
        variant="accent"
        size="lg"
        className="w-full"
        disabled={connecting}
        onClick={connectWallet}
      >
        {connecting ? "Connecting..." : "Connect Solana Wallet"}
      </Button>
      <GoogleSignInButton className="w-full" variant="outline" />
      {error && <p className="text-sm text-negative">{error}</p>}
    </div>
  );
}
