import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../../prisma/prisma.service';
import { PLAN_CODES, PRO_TRIAL_DAYS, type JwtPayload } from '@akatsukix/shared';
import type { SignupInput, LoginInput, VerifyOtpInput } from '@akatsukix/shared';
import { TelegramService } from '../telegram/telegram.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly telegram: TelegramService,
  ) {}

  async signup(input: SignupInput) {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new ConflictException('An account with this email already exists.');

    if (input.telegramUserId) {
      const telegramTaken = await this.prisma.user.findUnique({
        where: { telegramUserId: input.telegramUserId },
      });
      if (telegramTaken) {
        throw new ConflictException('This Telegram ID is already linked to another account.');
      }
    }

    const freePlan = await this.prisma.plan.findUnique({ where: { code: PLAN_CODES.FREE } });
    if (!freePlan) throw new BadRequestException('Default plan not seeded. Run `pnpm db:seed`.');

    const passwordHash = await argon2.hash(input.password);

    const user = await this.prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        planId: freePlan.id,
        status: 'PENDING',
        telegramUserId: input.telegramUserId,
        telegramVerified: false,
      },
    });

    // Create a default portfolio with ₹0 — cash is assigned on admin approval.
    await this.prisma.portfolio.create({
      data: {
        userId: user.id,
        cashBalance: 0,
        startingCash: 0,
        isDefault: true,
      },
    });

    // Send verification OTP if Telegram is provided.
    let otpSent = false;
    if (input.telegramUserId) {
      otpSent = await this.telegram.sendOtp({
        telegramUserId: input.telegramUserId,
        userId: user.id,
        purpose: 'SIGNUP',
      });
    }

    return {
      userId: user.id,
      status: user.status,
      telegramOtpSent: otpSent,
    };
  }

  async verifySignupOtp(input: VerifyOtpInput) {
    const ok = await this.telegram.verifyOtp({
      telegramUserId: input.telegramUserId,
      code: input.code,
      purpose: 'SIGNUP',
    });
    if (!ok) throw new BadRequestException('Invalid or expired OTP.');

    await this.prisma.user.updateMany({
      where: { telegramUserId: input.telegramUserId },
      data: { telegramVerified: true },
    });
    return { verified: true };
  }

  async login(input: LoginInput, meta: { ip?: string; userAgent?: string }) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: { plan: true },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials.');

    const ok = await argon2.verify(user.passwordHash, input.password);
    if (!ok) throw new UnauthorizedException('Invalid credentials.');

    switch (user.status) {
      case 'PENDING':
        throw new ForbiddenException(
          'Your account is awaiting admin approval. You will be notified on Telegram once approved.',
        );
      case 'REJECTED':
        throw new ForbiddenException(
          user.rejectedReason
            ? `Signup rejected: ${user.rejectedReason}`
            : 'Your signup was rejected.',
        );
      case 'SUSPENDED':
        throw new ForbiddenException('Your account has been suspended. Contact support.');
      case 'BANNED':
        throw new ForbiddenException('Your account has been banned.');
      case 'ACTIVE':
        break;
    }

    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
    const token = await this.jwt.signAsync(payload);

    await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: await argon2.hash(token),
        userAgent: meta.userAgent,
        ip: meta.ip,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        plan: user.plan.code,
        planExpiresAt: user.planExpiresAt,
        trialEndsAt: user.trialEndsAt,
        telegramUserId: user.telegramUserId,
        telegramVerified: user.telegramVerified,
      },
    };
  }

  /**
   * Admin-triggered approval. Starts the 2-day Pro trial.
   */
  async approveUser(userId: string, approvedById: string) {
    const proPlan = await this.prisma.plan.findUnique({ where: { code: PLAN_CODES.PRO } });
    if (!proPlan) throw new BadRequestException('PRO plan missing.');

    const trialEndsAt = new Date(Date.now() + PRO_TRIAL_DAYS * 24 * 60 * 60 * 1000);

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        status: 'ACTIVE',
        approvedAt: new Date(),
        approvedById,
        planId: proPlan.id,
        trialEndsAt,
        planExpiresAt: trialEndsAt,
      },
      include: { portfolios: true },
    });

    // Give them starting virtual cash equal to Pro plan cap.
    const primary = user.portfolios.find((p) => p.isDefault) ?? user.portfolios[0];
    if (primary) {
      await this.prisma.portfolio.update({
        where: { id: primary.id },
        data: {
          cashBalance: proPlan.maxVirtualCash,
          startingCash: proPlan.maxVirtualCash,
        },
      });
    }

    if (user.telegramUserId && user.telegramVerified) {
      await this.telegram.sendMessage(
        user.telegramUserId,
        `Welcome to AkatsukiX, ${user.name}!\n\nYour account has been approved. Enjoy a 2-day Pro trial — full F&O, commodities, bracket orders and journal unlocked.`,
      );
    }

    return user;
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { plan: true, flagOverrides: true, portfolios: true },
    });
    if (!user) throw new UnauthorizedException();
    return user;
  }
}
