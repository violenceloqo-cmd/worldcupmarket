"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, ArrowUpFromLine, Copy, Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { cn, formatCurrency } from "@/lib/utils";

type Cur = "SOL" | "USDC";

export function WalletPanel({
  balanceSol,
  balanceUsdc,
  hasWallet,
}: {
  balanceSol: number;
  balanceUsdc: number;
  hasWallet: boolean;
}) {
  const [currency, setCurrency] = useState<Cur>("USDC");

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold flex items-center gap-2">
            <ArrowDownToLine className="h-4 w-4 text-positive" /> Deposit
          </h3>
          <CurrencyToggle value={currency} onChange={setCurrency} />
        </div>
        <DepositFlow currency={currency} />
      </Card>

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold flex items-center gap-2">
            <ArrowUpFromLine className="h-4 w-4 text-accent" /> Withdraw
          </h3>
          <span className="text-sm font-mono text-muted">
            {currency === "SOL"
              ? formatCurrency(balanceSol, "SOL")
              : formatCurrency(balanceUsdc, "USDC")}{" "}
            available
          </span>
        </div>
        <WithdrawFlow currency={currency} hasWallet={hasWallet} />
      </Card>
    </div>
  );
}

function CurrencyToggle({ value, onChange }: { value: Cur; onChange: (c: Cur) => void }) {
  return (
    <div className="flex gap-1 rounded-lg bg-background p-1">
      {(["USDC", "SOL"] as const).map((c) => (
        <button
          key={c}
          onClick={() => onChange(c)}
          className={cn(
            "rounded-md px-3 py-1 text-xs font-medium cursor-pointer transition-colors",
            value === c ? "bg-surface-hover text-foreground" : "text-muted"
          )}
        >
          {c}
        </button>
      ))}
    </div>
  );
}

function DepositFlow({ currency }: { currency: Cur }) {
  const [copied, setCopied] = useState(false);

  const initiate = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/deposits/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Failed");
      return json as {
        deposit: { memo: string; escrowAddress: string | null };
        instructions: string;
      };
    },
  });

  if (!initiate.data) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted leading-relaxed">
          Generate a deposit reference, then send {currency} from any Solana wallet to
          the escrow address with the memo attached. Funds credit within a minute of
          confirmation.
        </p>
        <Button
          variant="accent"
          className="w-full"
          disabled={initiate.isPending}
          onClick={() => initiate.mutate()}
        >
          {initiate.isPending ? "Generating..." : `Generate ${currency} deposit address`}
        </Button>
        {initiate.error && (
          <p className="text-sm text-negative">{initiate.error.message}</p>
        )}
      </div>
    );
  }

  const { deposit } = initiate.data;
  return (
    <div className="space-y-3 text-sm">
      <Field label="Escrow address" value={deposit.escrowAddress ?? "Configure ESCROW_WALLET_ADDRESS"} />
      <Field
        label="Memo (required)"
        value={deposit.memo}
        copyable
        copied={copied}
        onCopy={() => {
          navigator.clipboard.writeText(deposit.memo);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      />
      <p className="text-xs text-muted leading-relaxed">
        Include the memo exactly — it links the transfer to your account. Deposits are
        scanned every minute.
      </p>
    </div>
  );
}

function Field({
  label,
  value,
  copyable,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  copyable?: boolean;
  copied?: boolean;
  onCopy?: () => void;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="mt-1 flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs break-all">
        <span className="flex-1">{value}</span>
        {copyable && (
          <button onClick={onCopy} className="shrink-0 text-muted hover:text-foreground cursor-pointer">
            {copied ? <Check className="h-4 w-4 text-positive" /> : <Copy className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

function WithdrawFlow({ currency, hasWallet }: { currency: Cur; hasWallet: boolean }) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [destination, setDestination] = useState("");

  const withdraw = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currency,
          amount: parseFloat(amount),
          destinationWallet: destination,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Withdrawal failed");
      return json;
    },
    onSuccess: () => {
      setAmount("");
      setDestination("");
      router.refresh();
    },
  });

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label>Amount ({currency})</Label>
        <Input
          type="number"
          min="0"
          step="any"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Destination wallet</Label>
        <Input
          placeholder="Solana address"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
        />
      </div>
      <Button
        variant="outline"
        className="w-full"
        disabled={!parseFloat(amount) || destination.length < 32 || withdraw.isPending}
        onClick={() => withdraw.mutate()}
      >
        {withdraw.isPending ? "Submitting..." : "Request withdrawal"}
      </Button>
      {withdraw.error && <p className="text-sm text-negative">{withdraw.error.message}</p>}
      {withdraw.isSuccess && (
        <p className="text-sm text-positive">
          Withdrawal requested. Small amounts process automatically; larger ones are
          reviewed by an admin.
        </p>
      )}
      {!hasWallet && (
        <p className="text-xs text-muted">
          Tip: link a wallet at sign-in to prefill your address.
        </p>
      )}
    </div>
  );
}
