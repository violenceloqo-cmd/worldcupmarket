"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { cn, formatCurrency } from "@/lib/utils";

interface Quote {
  shares: string;
  avgPrice: string;
  fee: string;
  total: string;
  priceImpact: string;
}

export function TradePanel({
  marketId,
  currency,
  yesPrice,
  status,
}: {
  marketId: string;
  currency: "SOL" | "USDC";
  yesPrice: number;
  status: string;
}) {
  const { data: session } = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [side, setSide] = useState<"YES" | "NO">("YES");
  const [action, setAction] = useState<"BUY" | "SELL">("BUY");
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const amt = parseFloat(amount);
  const validAmount = !isNaN(amt) && amt > 0;

  const updateInput = (fn: () => void) => {
    setQuote(null);
    setError(null);
    fn();
  };

  // Debounced quote fetch; stale responses are discarded via the cancel flag
  useEffect(() => {
    if (!validAmount) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/trades/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ marketId, side, action, amount: amt }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error?.message ?? "Quote failed");
        if (!cancelled) {
          setQuote(json.quote);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Quote failed");
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [marketId, side, action, amt, validAmount]);

  const trade = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/trades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ marketId, side, action, amount: amt, currency }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Trade failed");
      return json;
    },
    onSuccess: () => {
      setSuccess(true);
      setAmount("");
      setQuote(null);
      queryClient.invalidateQueries();
      router.refresh();
      setTimeout(() => setSuccess(false), 3000);
    },
    onError: (e) => setError(e.message),
  });

  const spotPrice = side === "YES" ? yesPrice : 1 - yesPrice;
  const shares = quote ? parseFloat(quote.shares) : 0;
  const payout = shares; // winning shares pay 1.0 each
  const profit = quote ? payout - parseFloat(quote.total) : 0;

  if (status !== "OPEN") {
    return (
      <div className="rounded-xl border border-border bg-surface p-5 text-center text-muted">
        This market is {status.toLowerCase()} and no longer trading.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => updateInput(() => setSide("YES"))}
          className={cn(
            "rounded-lg border py-3 font-semibold transition-colors cursor-pointer",
            side === "YES"
              ? "border-positive bg-positive/15 text-positive"
              : "border-border text-muted hover:text-foreground"
          )}
        >
          YES {Math.round(yesPrice * 100)}¢
        </button>
        <button
          onClick={() => updateInput(() => setSide("NO"))}
          className={cn(
            "rounded-lg border py-3 font-semibold transition-colors cursor-pointer",
            side === "NO"
              ? "border-negative bg-negative/15 text-negative"
              : "border-border text-muted hover:text-foreground"
          )}
        >
          NO {Math.round((1 - yesPrice) * 100)}¢
        </button>
      </div>

      <div className="flex gap-1 rounded-lg bg-background p-1">
        {(["BUY", "SELL"] as const).map((a) => (
          <button
            key={a}
            onClick={() => updateInput(() => setAction(a))}
            className={cn(
              "flex-1 rounded-md py-1.5 text-sm font-medium transition-colors cursor-pointer",
              action === a ? "bg-surface-hover text-foreground" : "text-muted"
            )}
          >
            {a === "BUY" ? "Buy" : "Sell"}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        <Label>{action === "BUY" ? `Amount (${currency})` : "Shares to sell"}</Label>
        <Input
          type="number"
          min="0"
          step="any"
          inputMode="decimal"
          placeholder="0.00"
          value={amount}
          onChange={(e) => updateInput(() => setAmount(e.target.value))}
        />
        <div className="flex gap-2">
          {[10, 50, 100, 500].map((v) => (
            <button
              key={v}
              onClick={() => updateInput(() => setAmount(String(v)))}
              className="flex-1 rounded-md border border-border py-1 text-xs text-muted hover:text-foreground cursor-pointer"
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 rounded-lg bg-background p-3 text-sm">
        <Row label="Avg price" value={quote ? `${(parseFloat(quote.avgPrice) * 100).toFixed(1)}¢` : `${(spotPrice * 100).toFixed(1)}¢`} />
        <Row label={action === "BUY" ? "Shares" : "You receive"} value={quote ? (action === "BUY" ? parseFloat(quote.shares).toFixed(2) : formatCurrency(quote.total, currency)) : "—"} />
        {action === "BUY" && (
          <>
            <Row label="Est. payout if correct" value={quote ? formatCurrency(payout, currency) : "—"} highlight />
            <Row
              label="Potential profit"
              value={quote ? `+${formatCurrency(profit, currency)}` : "—"}
              positive={profit > 0}
            />
          </>
        )}
        <Row label="Fee (2%)" value={quote ? formatCurrency(quote.fee, currency) : "—"} muted />
      </div>

      {error && <p className="text-sm text-negative">{error}</p>}
      {success && <p className="text-sm text-positive">Trade executed successfully.</p>}

      {session ? (
        <Button
          variant={side === "YES" ? "yesSolid" : "noSolid"}
          size="lg"
          className="w-full"
          disabled={!validAmount || !quote || trade.isPending}
          onClick={() => trade.mutate()}
        >
          {trade.isPending
            ? "Submitting..."
            : `${action === "BUY" ? "Buy" : "Sell"} ${side}`}
        </Button>
      ) : (
        <Button variant="accent" size="lg" className="w-full" onClick={() => router.push("/login")}>
          Sign in to trade
        </Button>
      )}
    </div>
  );
}

function Row({
  label,
  value,
  highlight,
  positive,
  muted,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  positive?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="flex justify-between">
      <span className="text-muted">{label}</span>
      <span
        className={cn(
          "font-mono",
          highlight && "font-semibold",
          positive && "text-positive",
          muted && "text-muted"
        )}
      >
        {value}
      </span>
    </div>
  );
}
