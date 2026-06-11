"use client";

import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompact } from "@/lib/utils";

interface Snapshot {
  volume24h: string;
  timestamp: string;
}

export function VolumeChart({ slug }: { slug: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["chart", slug, 30],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${slug}/chart?days=30`);
      if (!res.ok) throw new Error("Failed to load chart");
      return res.json() as Promise<{ snapshots: Snapshot[] }>;
    },
  });

  // Bucket snapshots by day
  const byDay = new Map<string, number>();
  for (const s of data?.snapshots ?? []) {
    const day = new Date(s.timestamp).toISOString().slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + parseFloat(s.volume24h));
  }
  const points = Array.from(byDay.entries()).map(([day, vol]) => ({ day, vol }));

  return (
    <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <h3 className="mb-4 font-semibold">Volume</h3>
      <div className="h-40">
        {isLoading ? (
          <div className="h-full animate-pulse rounded-lg bg-surface-hover" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={points} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
              <XAxis
                dataKey="day"
                tickFormatter={(d) =>
                  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                }
                stroke="#8d93ab"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatCompact(v)}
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
                formatter={(v) => [formatCompact(v as number), "Volume"]}
                cursor={{ fill: "rgba(0,229,195,0.06)" }}
              />
              <Bar dataKey="vol" fill="#00e5c3" opacity={0.7} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
