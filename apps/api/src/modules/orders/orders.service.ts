import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import Redis from 'ioredis';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { REDIS_CLIENT } from '../../redis/redis.module';
import type { PlaceOrderInput, Tick } from '@akatsukix/shared';
import { FEATURE_FLAGS } from '@akatsukix/shared';

/**
 * Paper-trading order service.
 *
 * MARKET orders: filled immediately using last cached tick LTP (or the
 *   order-book top if available). We simulate a 5-bps slippage.
 * LIMIT / SL / SL-M: stored as OPEN and filled by the tick-worker when
 *   a tick crosses the trigger. Order-matcher publishes fills to Redis
 *   pub/sub which this service also listens to, persisting trades and
 *   updating positions/holdings.
 */
@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);
  private readonly SLIPPAGE_BPS = 5; // 0.05%

  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async place(userId: string, input: PlaceOrderInput) {
    const flags = await this.users.getEffectiveFlags(userId);

    // segment gating
    if (input.segment === 'EQ' && !flags[FEATURE_FLAGS.SEGMENT_EQUITY])
      throw new BadRequestException('Equity trading is not enabled on your plan.');
    if (input.segment === 'MCX' && !flags[FEATURE_FLAGS.SEGMENT_COMMODITIES])
      throw new BadRequestException('Commodities are not enabled on your plan.');
    if (input.segment === 'FNO') {
      const underlying = input.symbol.toUpperCase();
      const isIndex = underlying.includes('NIFTY') || underlying.includes('BANKNIFTY');
      if (isIndex && !flags[FEATURE_FLAGS.SEGMENT_FNO_INDEX])
        throw new BadRequestException('Index F&O is not enabled on your plan.');
      if (!isIndex && !flags[FEATURE_FLAGS.SEGMENT_FNO_STOCK])
        throw new BadRequestException('Stock F&O is not enabled on your plan.');
    }

    // order-type gating
    if (input.type === 'MARKET' && !flags[FEATURE_FLAGS.ORDER_MARKET])
      throw new BadRequestException('Market orders are not enabled on your plan.');
    if (input.type === 'LIMIT' && !flags[FEATURE_FLAGS.ORDER_LIMIT])
      throw new BadRequestException('Limit orders are not enabled on your plan.');
    if ((input.type === 'SL' || input.type === 'SL_M') && !flags[FEATURE_FLAGS.ORDER_SL])
      throw new BadRequestException('Stop-loss orders are not enabled on your plan.');
    if (input.variety === 'BRACKET' && !flags[FEATURE_FLAGS.ORDER_BRACKET])
      throw new BadRequestException('Bracket orders are not enabled on your plan.');
    if (input.variety === 'COVER' && !flags[FEATURE_FLAGS.ORDER_COVER])
      throw new BadRequestException('Cover orders are not enabled on your plan.');

    const portfolio = input.portfolioId
      ? await this.prisma.portfolio.findFirst({ where: { id: input.portfolioId, userId } })
      : await this.prisma.portfolio.findFirst({ where: { userId, isDefault: true } });
    if (!portfolio) throw new NotFoundException('Portfolio not found');

    // Resolve fyers symbol (expects UI to pass a full fyers symbol in input.symbol
    // if not found in master it may still proceed — paper trade only)
    const symRow = await this.prisma.symbol.findFirst({
      where: {
        OR: [{ fyersSymbol: input.symbol }, { tradingSymbol: input.symbol }],
        exchange: input.exchange,
      },
    });
    const fyersSymbol = symRow?.fyersSymbol ?? `${input.exchange}:${input.symbol}`;
    const tradingSymbol = symRow?.tradingSymbol ?? input.symbol;

    const order = await this.prisma.order.create({
      data: {
        userId,
        portfolioId: portfolio.id,
        fyersSymbol,
        tradingSymbol,
        exchange: input.exchange,
        segment: input.segment,
        side: input.side,
        type: input.type,
        product: input.product,
        variety: input.variety,
        quantity: input.quantity,
        price: input.price !== undefined ? new Prisma.Decimal(input.price) : null,
        triggerPrice: input.triggerPrice !== undefined ? new Prisma.Decimal(input.triggerPrice) : null,
        stopLoss: input.stopLoss !== undefined ? new Prisma.Decimal(input.stopLoss) : null,
        target: input.target !== undefined ? new Prisma.Decimal(input.target) : null,
        status: 'OPEN',
      },
    });

    if (input.type === 'MARKET') {
      const price = await this.getMarketPrice(fyersSymbol, input.price);
      if (price === null) {
        await this.prisma.order.update({
          where: { id: order.id },
          data: {
            status: 'REJECTED',
            statusMessage: 'No live price available. Market closed or no subscription.',
          },
        });
        throw new BadRequestException(
          'No live price available for this symbol right now. Try a LIMIT order.',
        );
      }
      await this.fill(order.id, price);
    }

    // Publish an event so tick-worker can start watching this order for limit/SL fills.
    await this.redis.publish('order.new', JSON.stringify({ id: order.id, fyersSymbol }));
    return this.prisma.order.findUnique({ where: { id: order.id } });
  }

  /** Get LTP from Redis tick cache. Returns null if no tick is cached. */
  async getMarketPrice(fyersSymbol: string, fallback?: number): Promise<number | null> {
    const raw = await this.redis.get(`tick:${fyersSymbol}`);
    if (raw) {
      try {
        const t = JSON.parse(raw) as Tick;
        return t.ltp;
      } catch {
        /* ignore */
      }
    }
    return fallback ?? null;
  }

  /**
   * Internal: settle an order fill. Called by MARKET path here and by the
   * tick-worker matcher via Redis RPC (see applyExternalFill below).
   */
  async fill(orderId: string, fillPrice: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId } });
      if (!order) return;
      if (order.status === 'FILLED' || order.status === 'CANCELLED') return;

      const slipMult =
        order.side === 'BUY' ? 1 + this.SLIPPAGE_BPS / 10000 : 1 - this.SLIPPAGE_BPS / 10000;
      const effective = Number((fillPrice * slipMult).toFixed(2));
      const qty = order.quantity - order.filledQty;
      const notional = effective * qty;

      // simple charge model: 0.03% brokerage, capped at ₹20
      const charges = Math.min(20, notional * 0.0003);

      const portfolio = await tx.portfolio.findUnique({ where: { id: order.portfolioId } });
      if (!portfolio) throw new Error('Portfolio missing');

      // Cash impact
      const delta = order.side === 'BUY' ? -(notional + charges) : notional - charges;
      const newBalance = Number(portfolio.cashBalance) + delta;
      if (order.side === 'BUY' && newBalance < 0) {
        await tx.order.update({
          where: { id: orderId },
          data: { status: 'REJECTED', statusMessage: 'Insufficient cash' },
        });
        return;
      }

      await tx.portfolio.update({
        where: { id: portfolio.id },
        data: { cashBalance: new Prisma.Decimal(newBalance) },
      });

      await tx.transaction.create({
        data: {
          userId: order.userId,
          portfolioId: portfolio.id,
          type: order.side === 'BUY' ? 'DEBIT' : 'CREDIT',
          amount: new Prisma.Decimal(delta),
          balanceAfter: new Prisma.Decimal(newBalance),
          description: `${order.side} ${qty} ${order.tradingSymbol} @ ${effective}`,
          refOrderId: orderId,
        },
      });

      await tx.trade.create({
        data: {
          userId: order.userId,
          portfolioId: portfolio.id,
          orderId: order.id,
          fyersSymbol: order.fyersSymbol,
          tradingSymbol: order.tradingSymbol,
          exchange: order.exchange,
          segment: order.segment,
          side: order.side,
          quantity: qty,
          price: new Prisma.Decimal(effective),
          product: order.product,
          charges: new Prisma.Decimal(charges),
        },
      });

      await tx.order.update({
        where: { id: orderId },
        data: {
          filledQty: order.quantity,
          avgFillPrice: new Prisma.Decimal(effective),
          status: 'FILLED',
          filledAt: new Date(),
        },
      });

      // Position / holding update
      if (order.product === 'CNC') {
        const existing = await tx.holding.findUnique({
          where: { portfolioId_fyersSymbol: { portfolioId: portfolio.id, fyersSymbol: order.fyersSymbol } },
        });
        if (order.side === 'BUY') {
          if (existing) {
            const newQty = existing.quantity + qty;
            const newAvg = (Number(existing.avgPrice) * existing.quantity + effective * qty) / newQty;
            await tx.holding.update({
              where: { id: existing.id },
              data: { quantity: newQty, avgPrice: new Prisma.Decimal(newAvg) },
            });
          } else {
            await tx.holding.create({
              data: {
                userId: order.userId,
                portfolioId: portfolio.id,
                fyersSymbol: order.fyersSymbol,
                tradingSymbol: order.tradingSymbol,
                exchange: order.exchange,
                quantity: qty,
                avgPrice: new Prisma.Decimal(effective),
              },
            });
          }
        } else if (existing) {
          const newQty = existing.quantity - qty;
          if (newQty <= 0) {
            await tx.holding.delete({ where: { id: existing.id } });
          } else {
            await tx.holding.update({ where: { id: existing.id }, data: { quantity: newQty } });
          }
        }
      } else {
        // MIS / NRML => position netting
        const existing = await tx.position.findUnique({
          where: {
            portfolioId_fyersSymbol_product: {
              portfolioId: portfolio.id,
              fyersSymbol: order.fyersSymbol,
              product: order.product,
            },
          },
        });
        const signedQty = order.side === 'BUY' ? qty : -qty;
        if (!existing) {
          await tx.position.create({
            data: {
              userId: order.userId,
              portfolioId: portfolio.id,
              fyersSymbol: order.fyersSymbol,
              tradingSymbol: order.tradingSymbol,
              exchange: order.exchange,
              segment: order.segment,
              product: order.product,
              netQty: signedQty,
              avgPrice: new Prisma.Decimal(effective),
            },
          });
        } else {
          const newQty = existing.netQty + signedQty;
          const closingExisting =
            (existing.netQty > 0 && signedQty < 0) || (existing.netQty < 0 && signedQty > 0);
          let realized = Number(existing.realizedPnl);
          let avg = Number(existing.avgPrice);
          if (closingExisting) {
            const closeQty = Math.min(Math.abs(existing.netQty), Math.abs(signedQty));
            const sign = existing.netQty > 0 ? 1 : -1;
            realized += (effective - avg) * closeQty * sign;
          }
          if (newQty !== 0 && Math.sign(newQty) === Math.sign(existing.netQty) && Math.abs(newQty) > Math.abs(existing.netQty)) {
            const addedQty = Math.abs(signedQty);
            avg = (avg * Math.abs(existing.netQty) + effective * addedQty) / Math.abs(newQty);
          } else if (Math.sign(newQty) !== Math.sign(existing.netQty) && newQty !== 0) {
            avg = effective;
          }
          await tx.position.update({
            where: { id: existing.id },
            data: {
              netQty: newQty,
              avgPrice: new Prisma.Decimal(avg),
              realizedPnl: new Prisma.Decimal(realized),
            },
          });
        }
      }
    });
  }

  list(userId: string, status?: string) {
    return this.prisma.order.findMany({
      where: { userId, ...(status ? { status: status as 'OPEN' | 'FILLED' | 'CANCELLED' } : {}) },
      orderBy: { placedAt: 'desc' },
      take: 200,
    });
  }

  trades(userId: string) {
    return this.prisma.trade.findMany({
      where: { userId },
      orderBy: { executedAt: 'desc' },
      take: 200,
    });
  }

  async cancel(userId: string, id: string) {
    const order = await this.prisma.order.findFirst({ where: { id, userId } });
    if (!order) throw new NotFoundException();
    if (!['OPEN', 'PENDING', 'PARTIAL'].includes(order.status))
      throw new BadRequestException('Order cannot be cancelled in its current state');
    await this.prisma.order.update({
      where: { id },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });
    await this.redis.publish('order.cancelled', JSON.stringify({ id }));
    return { ok: true };
  }
}
