"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

const RANGES = [
  { label: "24H", days: 1 },
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "ALL", days: 90 },
];

interface Snapshot {
  yesPrice: string;
  noPrice: string;
  volume24h: string;
  timestamp: string;
}

export function ProbabilityChart({ slug }: { slug: string }) {
  const [days, setDays] = useState(30);

  const { data, isLoading } = useQuery({
    queryKey: ["chart", slug, days],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${slug}/chart?days=${days}`);
      if (!res.ok) throw new Error("Failed to load chart");
      return res.json() as Promise<{ snapshots: Snapshot[] }>;
    },
  });

  const points =
    data?.snapshots.map((s) => ({
      time: new Date(s.timestamp).getTime(),
      yes: Math.round(parseFloat(s.yesPrice) * 1000) / 10,
    })) ?? [];

  return (
    <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-semibold">YES Probability</h3>
        <div className="flex gap-1">
          {RANGES.map((r) => (
            <button
              key={r.label}
              onClick={() => setDays(r.days)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                days === r.days
                  ? "bg-accent/15 text-accent"
                  : "text-muted hover:text-foreground"
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-56 sm:h-72">
        {isLoading ? (
          <div className="h-full animate-pulse rounded-lg bg-surface-hover" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
              <defs>
                <linearGradient id="probFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1dd1a1" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#1dd1a1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="time"
                type="number"
                domain={["dataMin", "dataMax"]}
                tickFormatter={(t) =>
                  new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                }
                stroke="#8d93ab"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                stroke="#8d93ab"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "#10131f",
                  border: "1px solid #232940",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelFormatter={(t) => new Date(t as number).toLocaleString()}
                formatter={(v) => [`${v}%`, "YES"]}
              />
              <Area
                type="monotone"
                dataKey="yes"
                stroke="#1dd1a1"
                strokeWidth={2}
                fill="url(#probFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
