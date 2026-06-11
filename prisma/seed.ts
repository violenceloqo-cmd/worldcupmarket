import { PrismaClient, MarketCategory, Currency } from "@prisma/client";
import Decimal from "decimal.js";

const prisma = new PrismaClient();

interface SeedMarket {
  question: string;
  slug: string;
  description: string;
  category: MarketCategory;
  resolutionCriteria: string;
  resolutionSource: string;
  closesAt: Date;
  yesProb: number; // target starting probability
  liquidity: number;
  volume: number;
}

const CLOSE = new Date("2026-07-19T18:00:00Z"); // WC 2026 final
const GROUP_END = new Date("2026-06-27T23:59:00Z");

const MARKETS: SeedMarket[] = [
  {
    question: "Will Brazil win the 2026 FIFA World Cup?",
    slug: "brazil-win-world-cup-2026",
    description:
      "This market resolves YES if Brazil wins the 2026 FIFA World Cup final, lifting the trophy as tournament champions.",
    category: "TOURNAMENT_WINNER",
    resolutionCriteria:
      "Resolves YES if Brazil is the official champion of the 2026 FIFA World Cup as declared by FIFA. Resolves NO otherwise.",
    resolutionSource: "https://www.fifa.com",
    closesAt: CLOSE,
    yesProb: 0.23,
    liquidity: 340_000,
    volume: 1_240_000,
  },
  {
    question: "Will Kylian Mbappé score 5+ goals in the tournament?",
    slug: "mbappe-5-plus-goals-wc-2026",
    description:
      "Resolves YES if Kylian Mbappé scores five or more goals during the 2026 FIFA World Cup, across all stages. Own goals do not count; penalties in regulation and extra time count, shootout penalties do not.",
    category: "GOALS",
    resolutionCriteria:
      "Official FIFA goal statistics for the 2026 World Cup. Shootout goals excluded.",
    resolutionSource: "https://www.fifa.com",
    closesAt: CLOSE,
    yesProb: 0.31,
    liquidity: 180_000,
    volume: 760_000,
  },
  {
    question: "Will Argentina reach the semifinals?",
    slug: "argentina-semifinals-wc-2026",
    description:
      "Resolves YES if Argentina qualifies for the semifinal round of the 2026 FIFA World Cup.",
    category: "TEAM_PERFORMANCE",
    resolutionCriteria:
      "Resolves YES if Argentina plays in a 2026 World Cup semifinal match per the official FIFA bracket.",
    resolutionSource: "https://www.fifa.com",
    closesAt: new Date("2026-07-13T23:59:00Z"),
    yesProb: 0.42,
    liquidity: 220_000,
    volume: 980_000,
  },
  {
    question: "Will England be eliminated in the group stage?",
    slug: "england-group-stage-exit-wc-2026",
    description:
      "Resolves YES if England fails to advance from their group at the 2026 FIFA World Cup.",
    category: "TEAM_PERFORMANCE",
    resolutionCriteria:
      "Resolves YES if England does not qualify for the knockout rounds per official FIFA standings.",
    resolutionSource: "https://www.fifa.com",
    closesAt: GROUP_END,
    yesProb: 0.12,
    liquidity: 95_000,
    volume: 410_000,
  },
  {
    question: "Will Cristiano Ronaldo score during the tournament?",
    slug: "ronaldo-scores-wc-2026",
    description:
      "Resolves YES if Cristiano Ronaldo scores at least one goal at the 2026 FIFA World Cup. Shootout penalties excluded.",
    category: "PLAYER_PERFORMANCE",
    resolutionCriteria:
      "Official FIFA match statistics. Own goals and shootout goals do not count.",
    resolutionSource: "https://www.fifa.com",
    closesAt: CLOSE,
    yesProb: 0.58,
    liquidity: 150_000,
    volume: 890_000,
  },
  {
    question: "Will the 2026 World Cup final go to penalties?",
    slug: "final-penalties-wc-2026",
    description:
      "Resolves YES if the 2026 FIFA World Cup final is decided by a penalty shootout after extra time.",
    category: "SPECIAL",
    resolutionCriteria:
      "Resolves YES if the final match concludes with a penalty shootout per official FIFA records.",
    resolutionSource: "https://www.fifa.com",
    closesAt: CLOSE,
    yesProb: 0.18,
    liquidity: 60_000,
    volume: 230_000,
  },
  {
    question: "Will there be more than 150 goals scored in the World Cup?",
    slug: "150-plus-goals-wc-2026",
    description:
      "Resolves YES if the total number of goals scored across all 104 matches of the 2026 FIFA World Cup exceeds 150. Own goals count; shootout goals do not.",
    category: "RECORDS",
    resolutionCriteria:
      "Official FIFA aggregate goal count for the tournament, excluding penalty shootouts.",
    resolutionSource: "https://www.fifa.com",
    closesAt: CLOSE,
    yesProb: 0.71,
    liquidity: 110_000,
    volume: 540_000,
  },
  {
    question: "Will France and Brazil meet at any stage?",
    slug: "france-brazil-meet-wc-2026",
    description:
      "Resolves YES if France and Brazil play each other in any match of the 2026 FIFA World Cup.",
    category: "SPECIAL",
    resolutionCriteria: "Official FIFA match schedule and results.",
    resolutionSource: "https://www.fifa.com",
    closesAt: CLOSE,
    yesProb: 0.27,
    liquidity: 45_000,
    volume: 160_000,
  },
  {
    question: "Will the Golden Boot winner score 8+ goals?",
    slug: "golden-boot-8-plus-wc-2026",
    description:
      "Resolves YES if the 2026 World Cup Golden Boot winner finishes the tournament with eight or more goals.",
    category: "RECORDS",
    resolutionCriteria: "Official FIFA Golden Boot award statistics.",
    resolutionSource: "https://www.fifa.com",
    closesAt: CLOSE,
    yesProb: 0.22,
    liquidity: 70_000,
    volume: 290_000,
  },
  {
    question: "Will a host nation (USA, Mexico, Canada) reach the quarterfinals?",
    slug: "host-nation-quarterfinals-wc-2026",
    description:
      "Resolves YES if at least one of the three host nations reaches the quarterfinal round of the 2026 FIFA World Cup.",
    category: "TEAM_PERFORMANCE",
    resolutionCriteria:
      "Resolves YES if USA, Mexico, or Canada appears in a quarterfinal fixture per the official FIFA bracket.",
    resolutionSource: "https://www.fifa.com",
    closesAt: new Date("2026-07-09T23:59:00Z"),
    yesProb: 0.35,
    liquidity: 130_000,
    volume: 620_000,
  },
];

function poolsForProbability(prob: number, liquidity: number) {
  // priceYes = noPool / (yesPool + noPool) = prob
  // pick total = liquidity, then noPool = prob * total
  const total = liquidity;
  const noPool = prob * total;
  const yesPool = total - noPool;
  return { yesPool, noPool };
}

async function main() {
  console.log("Seeding WorldCup Markets...");

  const admin = await prisma.user.upsert({
    where: { email: "admin@worldcupmarkets.local" },
    update: {},
    create: {
      email: "admin@worldcupmarkets.local",
      name: "Admin",
      username: "admin",
      role: "ADMIN",
      balanceUsdc: new Decimal(1_000_000),
      balanceSol: new Decimal(10_000),
    },
  });

  const traderSeeds = [
    { username: "goalmachine", name: "Goal Machine", pnl: 48_230, volume: 890_000, wins: 34, losses: 12 },
    { username: "tiki_taka", name: "Tiki Taka", pnl: 31_450, volume: 1_250_000, wins: 51, losses: 30 },
    { username: "el_profeta", name: "El Profeta", pnl: 27_800, volume: 410_000, wins: 22, losses: 6 },
    { username: "offside_trap", name: "Offside Trap", pnl: 19_340, volume: 760_000, wins: 40, losses: 28 },
    { username: "var_check", name: "VAR Check", pnl: 12_115, volume: 530_000, wins: 25, losses: 19 },
    { username: "hat_trick_hero", name: "Hat-trick Hero", pnl: 8_920, volume: 320_000, wins: 18, losses: 14 },
    { username: "clean_sheet", name: "Clean Sheet", pnl: -4_310, volume: 280_000, wins: 11, losses: 21 },
    { username: "nutmeg_king", name: "Nutmeg King", pnl: 6_540, volume: 195_000, wins: 14, losses: 9 },
  ];

  const traders = [];
  for (const t of traderSeeds) {
    const user = await prisma.user.upsert({
      where: { email: `${t.username}@demo.local` },
      update: {},
      create: {
        email: `${t.username}@demo.local`,
        name: t.name,
        username: t.username,
        role: "USER",
        balanceUsdc: new Decimal(50_000),
        totalPnl: new Decimal(t.pnl),
        totalVolume: new Decimal(t.volume),
        winCount: t.wins,
        lossCount: t.losses,
        tradeCount: t.wins + t.losses,
      },
    });
    traders.push(user);
  }

  const competition = await prisma.competition.upsert({
    where: { slug: "fifa-world-cup-2026" },
    update: {},
    create: {
      name: "FIFA World Cup 2026",
      slug: "fifa-world-cup-2026",
      sport: "FOOTBALL",
      league: "WORLD_CUP",
      season: "2026",
      startDate: new Date("2026-06-11T00:00:00Z"),
      endDate: new Date("2026-07-19T23:59:00Z"),
    },
  });

  for (const m of MARKETS) {
    const { yesPool, noPool } = poolsForProbability(m.yesProb, m.liquidity);

    const market = await prisma.market.upsert({
      where: { slug: m.slug },
      update: {},
      create: {
        slug: m.slug,
        question: m.question,
        description: m.description,
        category: m.category,
        status: "OPEN",
        resolutionCriteria: m.resolutionCriteria,
        resolutionSource: m.resolutionSource,
        closesAt: m.closesAt,
        yesPool: new Decimal(yesPool),
        noPool: new Decimal(noPool),
        liquidity: new Decimal(m.liquidity),
        volume: new Decimal(m.volume),
        openInterest: new Decimal(m.volume * 0.4),
        currency: Currency.USDC,
        competitionId: competition.id,
        createdById: admin.id,
        approvedById: admin.id,
      },
    });

    // 30 days of hourly-ish price history wandering toward current prob
    const existing = await prisma.priceSnapshot.count({ where: { marketId: market.id } });
    if (existing === 0) {
      const snapshots = [];
      const points = 120;
      let p = Math.min(0.9, Math.max(0.1, m.yesProb + (Math.random() - 0.5) * 0.2));
      for (let i = points; i >= 0; i--) {
        const ts = new Date(Date.now() - i * 6 * 3_600_000);
        // mean-revert toward target with noise
        p = p + (m.yesProb - p) * 0.06 + (Math.random() - 0.5) * 0.025;
        p = Math.min(0.97, Math.max(0.03, p));
        snapshots.push({
          marketId: market.id,
          yesPrice: new Decimal(p.toFixed(6)),
          noPrice: new Decimal((1 - p).toFixed(6)),
          volume24h: new Decimal((m.volume / 60) * (0.5 + Math.random())),
          timestamp: ts,
        });
      }
      await prisma.priceSnapshot.createMany({ data: snapshots });
    }

    // Sample trades + positions for demo traders
    const tradeCount = await prisma.trade.count({ where: { marketId: market.id } });
    if (tradeCount === 0) {
      for (let i = 0; i < 12; i++) {
        const trader = traders[i % traders.length];
        const side = Math.random() > 0.5 ? "YES" : "NO";
        const price = side === "YES" ? m.yesProb : 1 - m.yesProb;
        const shares = 50 + Math.random() * 800;
        const cost = shares * price;
        await prisma.trade.create({
          data: {
            marketId: market.id,
            userId: trader.id,
            side,
            action: "BUY",
            currency: "USDC",
            shares: new Decimal(shares.toFixed(6)),
            pricePerShare: new Decimal(price.toFixed(6)),
            totalCost: new Decimal(cost.toFixed(6)),
            fee: new Decimal((cost * 0.02).toFixed(6)),
            createdAt: new Date(Date.now() - Math.random() * 20 * 86_400_000),
          },
        });
        await prisma.position.upsert({
          where: {
            marketId_userId_side: { marketId: market.id, userId: trader.id, side },
          },
          update: { shares: { increment: new Decimal(shares.toFixed(6)) } },
          create: {
            marketId: market.id,
            userId: trader.id,
            side,
            shares: new Decimal(shares.toFixed(6)),
            avgEntryPrice: new Decimal(price.toFixed(6)),
          },
        });
      }
    }
  }

  // Achievements
  await prisma.achievement.createMany({
    data: [
      { userId: traders[0].id, badge: "ORACLE" },
      { userId: traders[0].id, badge: "HUNDRED_TRADES" },
      { userId: traders[1].id, badge: "WHALE" },
      { userId: traders[2].id, badge: "HOT_STREAK" },
    ],
    skipDuplicates: true,
  });

  // Platform stats for the last 14 days
  for (let i = 0; i < 14; i++) {
    const date = new Date(Date.now() - i * 86_400_000);
    date.setUTCHours(0, 0, 0, 0);
    await prisma.platformStats.upsert({
      where: { date },
      update: {},
      create: {
        date,
        dailyVolume: new Decimal((150_000 + Math.random() * 300_000).toFixed(2)),
        revenue: new Decimal((3_000 + Math.random() * 6_000).toFixed(2)),
        activeUsers: Math.floor(800 + Math.random() * 1_200),
        marketCount: MARKETS.length,
        openInterest: new Decimal((1_800_000 + Math.random() * 500_000).toFixed(2)),
      },
    });
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
