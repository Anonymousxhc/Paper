import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ALL_FEATURE_FLAGS, type FeatureFlag } from '@akatsukix/shared';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getEffectiveFlags(userId: string): Promise<Record<FeatureFlag, boolean>> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { plan: true, flagOverrides: true },
    });
    if (!user) throw new NotFoundException();

    const now = Date.now();
    const planFlags = new Set<string>(user.plan.flags);
    const effective: Record<string, boolean> = {};
    for (const f of ALL_FEATURE_FLAGS) effective[f] = planFlags.has(f);
    for (const ov of user.flagOverrides) {
      if (ov.expiresAt && ov.expiresAt.getTime() < now) continue;
      effective[ov.flag] = ov.enabled;
    }
    return effective as Record<FeatureFlag, boolean>;
  }

  async getLimits(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { plan: true },
    });
    if (!user) throw new NotFoundException();
    return {
      maxVirtualCash: user.plan.maxVirtualCash,
      maxWatchlists: user.plan.maxWatchlists,
      maxSymbolsPerWatchlist: user.plan.maxSymbolsPerWatchlist,
      maxPortfolios: user.plan.maxPortfolios,
      portfolioResetPerMonth: user.plan.portfolioResetPerMonth,
    };
  }

  async linkTelegram(userId: string, telegramUserId: string) {
    const existing = await this.prisma.user.findUnique({ where: { telegramUserId } });
    if (existing && existing.id !== userId) {
      throw new NotFoundException('This Telegram ID is already in use by another account.');
    }
    return this.prisma.user.update({
      where: { id: userId },
      data: { telegramUserId, telegramVerified: false },
    });
  }
}
