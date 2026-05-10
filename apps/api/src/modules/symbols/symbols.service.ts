import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SymbolsService {
  constructor(private readonly prisma: PrismaService) {}

  search(q: string, segment?: string, take = 25) {
    return this.prisma.symbol.findMany({
      where: {
        active: true,
        ...(segment ? { segment: segment as 'EQ' | 'FNO' | 'MCX' } : {}),
        OR: [
          { tradingSymbol: { contains: q, mode: 'insensitive' } },
          { name: { contains: q, mode: 'insensitive' } },
          { fyersSymbol: { contains: q, mode: 'insensitive' } },
        ],
      },
      take,
    });
  }

  byFyers(fyersSymbol: string) {
    return this.prisma.symbol.findUnique({ where: { fyersSymbol } });
  }

  /**
   * Options chain for an underlying + expiry.
   * Returns CE + PE paired by strike.
   */
  async optionsChain(underlying: string, expiry?: Date) {
    const options = await this.prisma.symbol.findMany({
      where: {
        underlying,
        segment: 'FNO',
        instrumentType: { in: ['CE', 'PE'] },
        active: true,
        ...(expiry ? { expiry } : {}),
      },
      orderBy: { strikePrice: 'asc' },
    });
    const byStrike = new Map<string, { strike: number; ce?: typeof options[number]; pe?: typeof options[number] }>();
    for (const o of options) {
      const key = String(o.strikePrice ?? 0);
      if (!byStrike.has(key)) byStrike.set(key, { strike: Number(o.strikePrice ?? 0) });
      const row = byStrike.get(key)!;
      if (o.instrumentType === 'CE') row.ce = o;
      else if (o.instrumentType === 'PE') row.pe = o;
    }
    return Array.from(byStrike.values());
  }
}
