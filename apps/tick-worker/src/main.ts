/**
 * AkatsukiX tick-worker.
 *
 *   1. Connects to Fyers WebSocket (or runs a simulator if no creds).
 *   2. Publishes every tick to Redis `tick:<fyersSymbol>`  and caches the
 *      latest tick at the same key (TTL 60 s).
 *   3. Tracks open LIMIT / SL / SL_M orders and publishes "fill" events
 *      when the trigger crosses — the API persists the trade.
 *
 * Run:  pnpm --filter @akatsukix/tick-worker dev
 */
import Redis from 'ioredis';
import { PrismaClient } from '@prisma/client';
import type { Tick } from '@akatsukix/shared';
import { FyersSocket } from './fyers-socket.js';
import { OrderMatcher } from './matcher.js';

async function main() {
  const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379';
  const pub = new Redis(redisUrl);
  const sub = new Redis(redisUrl);
  const prisma = new PrismaClient();

  const matcher = new OrderMatcher(pub, prisma);
  await matcher.refreshFromDb();

  const fyers = new FyersSocket(pub, async () => {
    const creds = await prisma.fyersCredential.findUnique({ where: { id: 1 } });
    if (!creds || !creds.accessToken) return null;
    return { appId: creds.appId, accessToken: creds.accessToken };
  });

  const initialSymbols = (
    await prisma.symbol.findMany({ where: { active: true }, select: { fyersSymbol: true } })
  ).map((s) => s.fyersSymbol);
  await fyers.start(initialSymbols);

  // Listen to our own tick publishes to feed the matcher.
  await sub.psubscribe('tick:*');
  sub.on('pmessage', (_pat, _channel, message) => {
    try {
      const tick = JSON.parse(message) as Tick;
      matcher.onTick(tick);
    } catch {
      /* ignore */
    }
  });

  // React to newly placed / cancelled orders so the matcher stays current.
  await sub.subscribe('order.new', 'order.cancelled');
  sub.on('message', async (channel, message) => {
    try {
      const payload = JSON.parse(message) as { id?: string; fyersSymbol?: string };
      if (channel === 'order.new' && payload.id) {
        const ord = await prisma.order.findUnique({ where: { id: payload.id } });
        if (ord && ['OPEN', 'PENDING', 'PARTIAL'].includes(ord.status)) {
          matcher.track(ord);
          if (payload.fyersSymbol) fyers.subscribe([payload.fyersSymbol]);
        }
      } else if (channel === 'order.cancelled' && payload.id) {
        matcher.untrack(payload.id);
      }
    } catch (err) {
      console.warn('[tick-worker] event handler error', err);
    }
  });

  console.log('[tick-worker] ready.');

  const shutdown = async () => {
    console.log('[tick-worker] shutting down.');
    fyers.stop();
    await Promise.all([pub.quit(), sub.quit(), prisma.$disconnect()]);
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
