import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Leaderboard ranked by return % = (cashBalance + MTM) / startingCash - 1.
 * For simplicity we compute using cashBalance + cost-basis of open positions
 * instead of live MTM (cheaper to query). MTM version can be added later
 * using the Redis tick cache.
 */
@Injectable()
export class LeaderboardService {
  constructor(private readonly prisma: PrismaService) {}

  async top(limit = 50) {
    const users = await this.prisma.user.findMany({
      where: { status: 'ACTIVE' },
      include: {
        portfolios: { where: { isDefault: true }, include: { holdings: true, positions: true } },
      },
      take: 500, // cap for MVP
    });

    const rows = users
      .map((u) => {
        const p = u.portfolios[0];
        if (!p) return null;
        const starting = Number(p.startingCash);
        if (starting <= 0) return null;
        const invested = p.holdings.reduce(
          (s, h) => s + Number(h.avgPrice) * h.quantity,
          0,
        );
        const realized = p.positions.reduce((s, pos) => s + Number(pos.realizedPnl), 0);
        const equity = Number(p.cashBalance) + invested + realized;
        const retPct = (equity / starting - 1) * 100;
        return {
          userId: u.id,
          name: u.name,
          equity,
          returnPct: retPct,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .sort((a, b) => b.returnPct - a.returnPct)
      .slice(0, limit);

    return rows;
  }
}
