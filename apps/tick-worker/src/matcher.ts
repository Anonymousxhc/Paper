import type Redis from 'ioredis';
import type { PrismaClient } from '@prisma/client';
import type { Tick } from '@akatsukix/shared';

/**
 * Listens for ticks, checks open LIMIT / SL / SL_M orders, and
 * publishes a "fill" event to Redis when the trigger is crossed.
 *
 * The API (OrdersService.fill) subscribes to the "fill" channel
 * and actually persists the trade & updates balances.
 *
 * We keep the rules simple for the paper-trading scope:
 *   - LIMIT BUY  : fills when ltp <= price
 *   - LIMIT SELL : fills when ltp >= price
 *   - SL/SL_M BUY: fills when ltp >= triggerPrice
 *   - SL/SL_M SELL: fills when ltp <= triggerPrice
 */
export class OrderMatcher {
  /** open orders grouped by fyersSymbol */
  private readonly open = new Map<string, OpenOrder[]>();

  constructor(
    private readonly redis: Redis,
    private readonly prisma: PrismaClient,
  ) {}

  async refreshFromDb() {
    const orders = await this.prisma.order.findMany({
      where: { status: { in: ['OPEN', 'PENDING', 'PARTIAL'] }, type: { in: ['LIMIT', 'SL', 'SL_M'] } },
    });
    this.open.clear();
    for (const o of orders) this.track(o);
    console.log(`[matcher] tracking ${orders.length} open orders across ${this.open.size} symbols`);
  }

  track(order: {
    id: string;
    fyersSymbol: string;
    side: 'BUY' | 'SELL';
    type: string;
    price: unknown;
    triggerPrice: unknown;
  }) {
    const bucket = this.open.get(order.fyersSymbol) ?? [];
    bucket.push({
      id: order.id,
      side: order.side,
      type: order.type as OpenOrder['type'],
      price: order.price === null || order.price === undefined ? null : Number(order.price),
      triggerPrice: order.triggerPrice === null || order.triggerPrice === undefined ? null : Number(order.triggerPrice),
    });
    this.open.set(order.fyersSymbol, bucket);
  }

  untrack(id: string) {
    for (const [sym, bucket] of this.open.entries()) {
      const next = bucket.filter((o) => o.id !== id);
      if (next.length === 0) this.open.delete(sym);
      else this.open.set(sym, next);
    }
  }

  onTick(tick: Tick) {
    const bucket = this.open.get(tick.symbol);
    if (!bucket || bucket.length === 0) return;
    const remaining: OpenOrder[] = [];
    for (const ord of bucket) {
      if (this.shouldFill(ord, tick.ltp)) {
        void this.redis.publish('fill', JSON.stringify({ orderId: ord.id, price: tick.ltp }));
      } else {
        remaining.push(ord);
      }
    }
    if (remaining.length === 0) this.open.delete(tick.symbol);
    else this.open.set(tick.symbol, remaining);
  }

  private shouldFill(o: OpenOrder, ltp: number): boolean {
    if (o.type === 'LIMIT' && o.price !== null) {
      return o.side === 'BUY' ? ltp <= o.price : ltp >= o.price;
    }
    if ((o.type === 'SL' || o.type === 'SL_M') && o.triggerPrice !== null) {
      return o.side === 'BUY' ? ltp >= o.triggerPrice : ltp <= o.triggerPrice;
    }
    return false;
  }
}

interface OpenOrder {
  id: string;
  side: 'BUY' | 'SELL';
  type: 'LIMIT' | 'SL' | 'SL_M';
  price: number | null;
  triggerPrice: number | null;
}
