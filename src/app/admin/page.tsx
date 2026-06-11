import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth/config";
import { prisma } from "@/lib/db/prisma";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const metadata = { title: "Admin" };

function dayAgoDate() {
  return new Date(Date.now() - 86_400_000);
}

export default async function AdminPage() {
  const session = await getAuthSession();
  if (session?.user?.role !== "ADMIN") redirect("/login");

  const dayAgo = dayAgoDate();

  const [
    marketCount,
    openMarkets,
    userCount,
    dailyTrades,
    openInterest,
    stats,
    pendingProposals,
    awaitingResolution,
    openDisputes,
    pendingWithdrawals,
  ] = await Promise.all([
    prisma.market.count(),
    prisma.market.count({ where: { status: "OPEN" } }),
    prisma.user.count(),
    prisma.trade.aggregate({
      where: { createdAt: { gte: dayAgo } },
      _sum: { totalCost: true, fee: true },
      _count: true,
    }),
    prisma.market.aggregate({
      where: { status: "OPEN" },
      _sum: { openInterest: true },
    }),
    prisma.platformStats.findMany({ orderBy: { date: "asc" }, take: 14 }),
    prisma.marketProposal.findMany({
      where: { status: "SUBMITTED" },
      orderBy: { createdAt: "asc" },
      include: { submittedBy: { select: { username: true, name: true } } },
    }),
    prisma.market.findMany({
      where: { status: { in: ["CLOSED", "DISPUTED"] } },
      orderBy: { closesAt: "asc" },
      take: 20,
    }),
    prisma.dispute.findMany({
      where: { status: { in: ["OPEN", "UNDER_REVIEW"] } },
      include: {
        market: { select: { question: true, slug: true } },
        user: { select: { username: true, name: true } },
      },
    }),
    prisma.withdrawal.findMany({
      where: { status: "PENDING" },
      orderBy: { requestedAt: "asc" },
      include: { user: { select: { username: true, name: true } } },
    }),
  ]);

  return (
    <AdminDashboard
      kpis={{
        marketCount,
        openMarkets,
        userCount,
        dailyVolume: Number(dailyTrades._sum.totalCost ?? 0),
        dailyRevenue: Number(dailyTrades._sum.fee ?? 0),
        dailyTrades: dailyTrades._count,
        openInterest: Number(openInterest._sum.openInterest ?? 0),
      }}
      history={stats.map((s) => ({
        date: s.date.toISOString().slice(0, 10),
        volume: Number(s.dailyVolume),
        revenue: Number(s.revenue),
        users: s.activeUsers,
      }))}
      proposals={pendingProposals.map((p) => ({
        id: p.id,
        question: p.question,
        category: p.category,
        closesAt: p.closesAt.toISOString(),
        initialLiquidity: Number(p.initialLiquidity),
        currency: p.currency,
        submittedBy: p.submittedBy.username ?? p.submittedBy.name ?? "anon",
      }))}
      markets={awaitingResolution.map((m) => ({
        id: m.id,
        slug: m.slug,
        question: m.question,
        status: m.status,
        closesAt: m.closesAt.toISOString(),
        volume: Number(m.volume),
      }))}
      disputes={openDisputes.map((d) => ({
        id: d.id,
        question: d.market.question,
        slug: d.market.slug,
        reason: d.reason,
        username: d.user.username ?? d.user.name ?? "anon",
        status: d.status,
      }))}
      withdrawals={pendingWithdrawals.map((w) => ({
        id: w.id,
        username: w.user.username ?? w.user.name ?? "anon",
        amount: Number(w.amount),
        currency: w.currency,
        destination: w.destinationWallet,
        requestedAt: w.requestedAt.toISOString(),
      }))}
    />
  );
}
