# WorldCup Markets

Football prediction markets — trade probabilities, not bets. Starting with the 2026 FIFA World Cup, expandable to Champions League, Premier League, La Liga, and beyond.

Built like Polymarket, specialized for football: users buy and sell YES/NO shares on outcomes, priced by an internal constant-product market maker (CPMM), funded with real SOL or USDC via Solana.

## Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js (App Router), React, TypeScript |
| Styling | Tailwind CSS v4, Framer Motion, Recharts |
| Database | Supabase (PostgreSQL) + Prisma |
| Auth | Supabase Auth (Google) + NextAuth v5 (sessions, Solana wallet sign-in) |
| Payments | Solana — SOL & USDC deposits/withdrawals via platform escrow |
| Testing | Vitest (unit), Playwright (e2e) |
| Deploy | Vercel (+ cron jobs) or Docker |

## Quick start

```bash
# 1. Install
npm install

# 2. Supabase CLI — log in and link your project
npm run supabase:login
npm run supabase:link          # pick your Supabase project
npm run supabase:projects      # list projects / copy project ref

# 3. Configure .env
cp .env.example .env
# In Supabase Dashboard → Project Settings → Database, copy:
#   Transaction pooler (6543) → DATABASE_URL  (add ?pgbouncer=true)
#   Direct connection (5432)  → DIRECT_URL
# Also set AUTH_SECRET: openssl rand -base64 32
# In Supabase Dashboard → Project Settings → API, copy URL + anon key to .env
# Enable Google under Authentication → Providers; redirect URL: http://localhost:3000/auth/callback

# 4. Migrate and seed remote Supabase DB
npm run db:migrate:deploy
npm run db:seed

# 5. Run
npm run dev
```

Open http://localhost:3000. Seed data includes 10 World Cup 2026 markets, 30 days of price history, demo traders, and an admin user (`admin@worldcupmarkets.local`).

**Local Postgres (optional):** `docker compose -f docker/docker-compose.yml up -d` still works for offline dev — point `DATABASE_URL` and `DIRECT_URL` at `postgresql://worldcup:worldcup@localhost:5432/worldcup_markets`.

## Scripts

- `npm run dev` — dev server
- `npm run build` / `npm start` — production
- `npm run test` — CPMM unit tests
- `npm run test:e2e` — Playwright e2e (requires seeded DB)
- `npm run db:migrate` / `db:migrate:deploy` / `db:seed` / `db:studio`
- `npm run supabase:login` / `supabase:link` / `supabase:status` / `supabase:projects`

## Architecture

- **CPMM engine** (`src/lib/amm/cpmm.ts`) — binary-outcome constant product market maker. Buys mint complete sets into both pools then withdraw the chosen side; sells solve the inverse quadratic. 2% fee (configurable per market via `feeBps`).
- **Trade execution** (`src/lib/markets/trade-service.ts`) — single Prisma transaction with `SELECT ... FOR UPDATE` row lock on the market to prevent concurrent pool corruption. Writes Trade, Position, LedgerEntry, and PriceSnapshot atomically.
- **Ledger** — every balance change (deposit, withdrawal, trade, resolution payout) is an append-only `LedgerEntry` with `balanceAfter` for a full audit trail.
- **Solana** (`src/lib/solana/`) — memo-based deposit detection (cron polls escrow address), automated withdrawal signing under a per-currency threshold, larger amounts queued for admin.
- **Resolution** (`src/lib/markets/resolution.ts`) — admin resolves YES/NO/INVALID; winning shares pay 1.0, INVALID refunds at average entry.
- **RBAC** — `USER`, `TRUSTED_CREATOR` (can propose markets), `ADMIN` (approve/resolve/manage). Enforced in middleware and per-route.

### Market lifecycle

```
Proposal (TRUSTED_CREATOR) → PENDING_APPROVAL → OPEN → CLOSED (auto, cron) → RESOLVED
                                  ↓ reject                      ↘ DISPUTED → RESOLVED
```

## Deployment

**Vercel:** connect repo, set env vars from `.env.example`, use Supabase Postgres (`DATABASE_URL` + `DIRECT_URL`). `vercel.json` configures cron for deposit scanning (1 min) and market auto-close (5 min). Protect crons with `CRON_SECRET`.

**Docker:** `docker build -f docker/Dockerfile .` — multi-stage standalone build.

## Environment variables

See [.env.example](.env.example). Critical for production:

- `DATABASE_URL` — Supabase transaction pooler (port 6543, `?pgbouncer=true`)
- `DIRECT_URL` — Supabase direct connection (port 5432, for Prisma migrations)
- `AUTH_SECRET` — `openssl rand -base64 32`
- `ESCROW_WALLET_PRIVATE_KEY` — base58 keypair; store in KMS/secret manager, never in code
- `SOLANA_RPC_URL` — dedicated RPC (Helius/QuickNode) for mainnet
- `CRON_SECRET` — bearer token protecting cron endpoints

## Compliance note

Real-money prediction markets are regulated in many jurisdictions. Gate launch regions behind legal review; the footer and login include disclosure hooks.

## Future expansion

The schema is designed for growth: `Competition.sport/league` enums (multi-sport), abstracted trading engine (swap CPMM for on-chain AMM), currency enum (more tokens/fiat), and versionable REST API (mobile apps).
