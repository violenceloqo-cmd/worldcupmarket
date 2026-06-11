"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";
import { CATEGORIES } from "@/config/categories";

export function CreateMarketForm() {
  const [form, setForm] = useState({
    question: "",
    description: "",
    category: "SPECIAL",
    resolutionCriteria: "",
    resolutionSource: "",
    closesAt: "",
    initialLiquidity: "1000",
    currency: "USDC",
  });

  const submit = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/markets/propose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          closesAt: new Date(form.closesAt).toISOString(),
          initialLiquidity: parseFloat(form.initialLiquidity),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Submission failed");
      return json;
    },
  });

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  if (submit.isSuccess) {
    return (
      <div className="rounded-xl border border-positive/30 bg-positive/10 p-6 text-center">
        <p className="font-semibold text-positive mb-1">Proposal submitted</p>
        <p className="text-sm text-muted">
          Your market is pending admin approval. You will see it live once reviewed.
        </p>
      </div>
    );
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit.mutate();
      }}
    >
      <div className="space-y-1.5">
        <Label>Question</Label>
        <Input
          required
          minLength={10}
          placeholder="Will Brazil win the 2026 FIFA World Cup?"
          value={form.question}
          onChange={set("question")}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Description</Label>
        <Textarea
          required
          minLength={20}
          placeholder="Explain the market context and what traders are predicting..."
          value={form.description}
          onChange={set("description")}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Category</Label>
          <select
            className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
            value={form.category}
            onChange={set("category")}
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label>Closing date</Label>
          <Input
            required
            type="datetime-local"
            value={form.closesAt}
            onChange={set("closesAt")}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Resolution criteria</Label>
        <Textarea
          required
          minLength={20}
          placeholder="Exactly how will this market resolve YES or NO?"
          value={form.resolutionCriteria}
          onChange={set("resolutionCriteria")}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Resolution source (URL)</Label>
        <Input
          required
          type="url"
          placeholder="https://www.fifa.com"
          value={form.resolutionSource}
          onChange={set("resolutionSource")}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Initial liquidity</Label>
          <Input
            required
            type="number"
            min="100"
            value={form.initialLiquidity}
            onChange={set("initialLiquidity")}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Currency</Label>
          <select
            className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
            value={form.currency}
            onChange={set("currency")}
          >
            <option value="USDC">USDC</option>
            <option value="SOL">SOL</option>
          </select>
        </div>
      </div>

      {submit.error && <p className="text-sm text-negative">{submit.error.message}</p>}

      <Button variant="accent" size="lg" className="w-full" disabled={submit.isPending}>
        {submit.isPending ? "Submitting..." : "Submit for review"}
      </Button>
    </form>
  );
}
