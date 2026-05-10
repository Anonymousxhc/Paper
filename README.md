# AkatsukiX

A multi-user paper-trading platform for Indian markets — **Equity, F&O, and Commodities** — powered by live data from the Fyers API.

The UI is designed to feel like the Zerodha Kite Android app: mobile-first, smooth, professional.

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | Next.js 14 (App Router) + TypeScript + Tailwind + shadcn-style UI + Framer Motion + TradingView Lightweight Charts |
| Backend API | NestJS + Prisma + PostgreSQL + Redis + Socket.IO + BullMQ |
| Tick worker | Node.js service holding the Fyers WebSocket, publishing ticks to Redis pub/sub, matching pending limit/SL orders |
| Telegram bot | grammY — `/start` returns user's Telegram ID, delivers OTPs and notifications |
| Auth | Email + password (JWT), optional Telegram OTP verification |
| Deployment | Self-hosted (Oracle Ampere ARM + Azure). No Docker required — runs as plain Node processes behind Nginx + PM2 / systemd. |

## Monorepo layout

```
akatsukix/
  apps/
    web/            Next.js 14 frontend (Kite-Android-style UI)
    api/            NestJS backend + Prisma schema
    bot/            Telegram bot (grammY)
    tick-worker/    Fyers WebSocket -> Redis pub/sub + order matcher
  packages/
    shared/         Shared types, Zod schemas, plan & feature-flag definitions
```

## Prerequisites

- Node.js >= 20
- pnpm >= 9 (`npm i -g pnpm`)
- PostgreSQL 15+ running locally (or remote)
- Redis 7+ running locally (or remote)

## Setup

```bash
# 1. Install everything
pnpm install

# 2. Copy env files
cp .env.example apps/api/.env
cp .env.example apps/web/.env.local
cp .env.example apps/bot/.env
cp .env.example apps/tick-worker/.env

# 3. Create DB + run migrations + seed admin / plans / sample symbols
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# 4. Start everything (4 processes: web, api, bot, tick-worker)
pnpm dev
```

- Web:        http://localhost:3000
- API:        http://localhost:4000
- Bot health: http://localhost:4100/health

Default admin login is printed after `pnpm db:seed`.

## Feature map

### User-facing
- Email/password signup, optional Telegram OTP verification
- Admin approval gate (users cannot log in until approved)
- 3 plans — Free / Pro / Premium — each with a set of feature flags
- Admin overrides any feature flag per user (or for "all users")
- Watchlists (multi-segment: NSE / NFO / MCX)
- Live prices via Fyers WebSocket → Redis → Socket.IO → browser
- TradingView Lightweight Charts (candlestick + line)
- Order placement — MARKET, LIMIT, SL, SL-M, BRACKET, COVER
- Positions, Holdings, Orderbook, Tradebook, Funds
- Realized + unrealized P&L, daily P&L
- Options chain with Greeks (Pro / Premium)
- Margin calculator (Pro / Premium)
- Leaderboard (returns % across time windows)
- Trading journal, EOD reports, CSV/XLSX export (Premium)

### Admin
- Dashboard (users, pending approvals, system health)
- User management (list, search, filter, suspend, ban)
- Approve / reject pending signups
- Assign plan, set virtual cash, reset portfolio
- Reset password (temporary password, delivered via Telegram if linked)
- Feature-flag overrides (per user / bulk / all users)
- Plans CRUD
- Announcements (push to Telegram + in-app banner)
- Audit log
- Fyers credentials + OAuth token refresh
- Symbol universe management (pull NSE / NFO / MCX master)

## Running in production

Each app can be built and run as a plain Node process:

```bash
pnpm build
node apps/api/dist/main.js          # behind Nginx on port 4000
node apps/tick-worker/dist/main.js  # no external port
node apps/bot/dist/main.js          # behind Nginx on port 4100 (if webhook mode)
cd apps/web && pnpm start           # behind Nginx on port 3000
```

Use `pm2` or a `systemd` unit per process. No Docker needed.

## License

MIT — see [LICENSE](./LICENSE).
