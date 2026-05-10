import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { TelegramService } from '../telegram/telegram.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
    private readonly telegram: TelegramService,
  ) {}

  async stats() {
    const [total, pending, active, suspended, banned] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: 'PENDING' } }),
      this.prisma.user.count({ where: { status: 'ACTIVE' } }),
      this.prisma.user.count({ where: { status: 'SUSPENDED' } }),
      this.prisma.user.count({ where: { status: 'BANNED' } }),
    ]);
    const ordersToday = await this.prisma.order.count({
      where: { placedAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
    });
    return { total, pending, active, suspended, banned, ordersToday };
  }

  listUsers(opts: { q?: string; status?: string; plan?: string; take: number; skip: number }) {
    const where: Record<string, unknown> = {};
    if (opts.status) where.status = opts.status;
    if (opts.plan) where.plan = { code: opts.plan };
    if (opts.q) {
      where.OR = [
        { email: { contains: opts.q, mode: 'insensitive' } },
        { name: { contains: opts.q, mode: 'insensitive' } },
        { telegramUserId: { contains: opts.q } },
      ];
    }
    return this.prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { plan: true },
      take: opts.take,
      skip: opts.skip,
    });
  }

  userDetail(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        plan: true,
        flagOverrides: true,
        portfolios: true,
        _count: { select: { orders: true, trades: true } },
      },
    });
  }

  async updateUser(
    id: string,
    input: { status?: string; planCode?: string; virtualCash?: number; note?: string },
    actorId: string,
  ) {
    const patch: Record<string, unknown> = {};
    if (input.status) patch.status = input.status;
    if (input.note !== undefined) patch.adminNote = input.note;
    if (input.planCode) {
      const plan = await this.prisma.plan.findUnique({ where: { code: input.planCode } });
      if (!plan) throw new BadRequestException('Unknown plan');
      patch.planId = plan.id;
      patch.planAssignedAt = new Date();
    }
    const user = await this.prisma.user.update({ where: { id }, data: patch });
    if (input.virtualCash !== undefined) {
      const portfolio = await this.prisma.portfolio.findFirst({
        where: { userId: id, isDefault: true },
      });
      if (portfolio) {
        await this.prisma.portfolio.update({
          where: { id: portfolio.id },
          data: { cashBalance: input.virtualCash, startingCash: input.virtualCash },
        });
      }
    }
    await this.audit(actorId, 'USER_UPDATED', 'User', id, input);
    return user;
  }

  approve(id: string, actorId: string) {
    return this.auth.approveUser(id, actorId).then(async (u) => {
      await this.audit(actorId, 'USER_APPROVED', 'User', id);
      return u;
    });
  }

  async reject(id: string, reason: string | undefined, actorId: string) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { status: 'REJECTED', rejectedReason: reason ?? null },
    });
    if (user.telegramUserId && user.telegramVerified) {
      await this.telegram.sendMessage(
        user.telegramUserId,
        `Your AkatsukiX signup was rejected.${reason ? `\nReason: ${reason}` : ''}`,
      );
    }
    await this.audit(actorId, 'USER_REJECTED', 'User', id, { reason });
    return user;
  }

  async resetPassword(id: string, actorId: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException();
    const tempPassword = randomBytes(6).toString('base64url');
    const passwordHash = await argon2.hash(tempPassword);
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });

    if (user.telegramUserId && user.telegramVerified) {
      await this.telegram.sendMessage(
        user.telegramUserId,
        `Your AkatsukiX password has been reset by an administrator.\n\nTemporary password: ${tempPassword}\n\nLog in and change it immediately.`,
      );
    }
    await this.audit(actorId, 'PASSWORD_RESET', 'User', id);
    return { tempPassword, delivered: Boolean(user.telegramUserId && user.telegramVerified) };
  }

  async resetPortfolio(id: string, actorId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { plan: true, portfolios: true },
    });
    if (!user) throw new NotFoundException();
    const primary = user.portfolios.find((p) => p.isDefault);
    if (!primary) throw new NotFoundException('Default portfolio missing');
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
    await this.audit(actorId, 'PORTFOLIO_RESET', 'User', id);
    return { ok: true };
  }

  async applyFlagOverride(
    input: { userIds: string[]; flag: string; enabled: boolean; expiresAt?: Date },
    actorId: string,
  ) {
    for (const uid of input.userIds) {
      await this.prisma.userFlagOverride.upsert({
        where: { userId_flag: { userId: uid, flag: input.flag } },
        create: {
          userId: uid,
          flag: input.flag,
          enabled: input.enabled,
          expiresAt: input.expiresAt,
          createdById: actorId,
        },
        update: {
          enabled: input.enabled,
          expiresAt: input.expiresAt,
          createdById: actorId,
        },
      });
    }
    await this.audit(actorId, 'FLAG_OVERRIDE', 'Flag', input.flag, input);
    return { ok: true, count: input.userIds.length };
  }

  async broadcast(
    input: { title: string; body: string; sendTelegram: boolean; showInApp: boolean },
    actorId: string,
  ) {
    const ann = await this.prisma.announcement.create({
      data: { ...input, createdById: actorId },
    });
    if (input.sendTelegram) {
      const users = await this.prisma.user.findMany({
        where: { telegramVerified: true, status: 'ACTIVE' },
        select: { telegramUserId: true },
      });
      for (const u of users) {
        if (u.telegramUserId) {
          void this.telegram.sendMessage(u.telegramUserId, `${input.title}\n\n${input.body}`);
        }
      }
    }
    await this.audit(actorId, 'ANNOUNCEMENT', 'Announcement', ann.id, input);
    return ann;
  }

  auditTail(take: number) {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take,
      include: { actor: { select: { email: true, name: true } } },
    });
  }

  private audit(
    actorId: string | null,
    action: string,
    targetType?: string,
    targetId?: string,
    metadata?: unknown,
  ) {
    return this.prisma.auditLog.create({
      data: {
        actorId,
        action,
        targetType,
        targetId,
        metadata: metadata ? (metadata as Record<string, unknown>) : undefined,
      },
    });
  }
}
