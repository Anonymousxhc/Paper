import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import Redis from 'ioredis';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { REDIS_CLIENT } from '../../redis/redis.module';
import { FyersService } from '../fyers/fyers.service';

@UseGuards(JwtAuthGuard)
@Controller('market')
export class MarketDataController {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly fyers: FyersService,
  ) {}

  /** Snapshot LTP from Redis cache; falls back to Fyers REST quote. */
  @Get('quote')
  async quote(@Query('symbols') symbolsCsv: string) {
    const symbols = symbolsCsv?.split(',').map((s) => s.trim()).filter(Boolean) ?? [];
    if (symbols.length === 0) return {};
    const result: Record<string, unknown> = {};
    await Promise.all(
      symbols.map(async (s) => {
        const cached = await this.redis.get(`tick:${s}`);
        if (cached) {
          result[s] = JSON.parse(cached);
        } else {
          try {
            result[s] = await this.fyers.quote(s);
          } catch {
            result[s] = null;
          }
        }
      }),
    );
    return result;
  }

  @Get('history')
  history(
    @Query('symbol') symbol: string,
    @Query('resolution') resolution = 'D',
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.fyers.history(symbol, resolution, from, to);
  }
}
