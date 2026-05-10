import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { FEATURE_FLAGS } from '@akatsukix/shared';
import { UsersService } from '../users/users.service';

@Injectable()
export class PortfolioService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  async summary(userId: string) {
    const portfolio = await this.prisma.portfolio.findFirst({
      where: { userId, isDefault: true },
      include: {
        holdings: true,
        positions: true,
      },
    });
    if (!portfolio) throw new NotFoundException();

    const invested = portfolio.holdings.reduce(
      (s, h) => s + Number(h.avgPrice) * h.quantity,
      0,
    );
    const realizedPnl = portfolio.positions.reduce((s, p) => s + Number(p.realizedPnl), 0);

    return {
      portfolioId: portfolio.id,
      cashBalance: Number(portfolio.cashBalance),
      startingCash: Number(portfolio.startingCash),
      invested,
      realizedPnl,
      holdingsCount: portfolio.holdings.length,
      positionsCount: portfolio.positions.filter((p) => p.netQty !== 0).length,
    };
  }

  async positions(userId: string) {
    return this.prisma.position.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async holdings(userId: string) {
    return this.prisma.holding.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async funds(userId: string) {
    const portfolio = await this.prisma.portfolio.findFirst({
      where: { userId, isDefault: true },
    });
    if (!portfolio) throw new NotFoundException();
    const lastTxns = await this.prisma.transaction.findMany({
      where: { portfolioId: portfolio.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return { portfolio, transactions: lastTxns };
  }

  async resetSelf(userId: string) {
    const flags = await this.users.getEffectiveFlags(userId);
    if (!flags[FEATURE_FLAGS.PORTFOLIO_RESET_SELF])
      throw new BadRequestException('Portfolio reset is not available on your plan.');
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { plan: true, portfolios: true },
    });
    if (!user) throw new NotFoundException();
    const primary = user.portfolios.find((p) => p.isDefault);
    if (!primary) throw new NotFoundException('No portfolio');
    await this.prisma.$transaction([
      this.prisma.order.deleteMany({ where: { portfolioId: primary.id } }),
      this.prisma.trade.deleteMany({ where: { portfolioId: primary.id } }),
      this.prisma.position.deleteMany({ where: { portfolioId: primary.id } }),
      this.prisma.holding.deleteMany({ where: { portfolioId: primary.id } }),
      this.prisma.transaction.deleteMany({ where: { portfolioId: primary.id } }),
      this.prisma.portfolio.update({
        where: { id: primary.id },
        data: {
          cashBalance: user.plan.maxVirtualCash,
          startingCash: user.plan.maxVirtualCash,
          lastResetAt: new Date(),
        },
      }),
    ]);
    return { ok: true };
  }
}
