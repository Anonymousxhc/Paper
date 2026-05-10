import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '@akatsukix/shared';
import { UsersService } from './users.service';
import { TelegramService } from '../telegram/telegram.service';
import { ZodBody } from '../../common/zod.pipe';
import { linkTelegramSchema, verifyOtpSchema } from '@akatsukix/shared';

@UseGuards(JwtAuthGuard)
@Controller('users/me')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly telegram: TelegramService,
  ) {}

  @Get('flags')
  flags(@CurrentUser() u: JwtPayload) {
    return this.users.getEffectiveFlags(u.sub);
  }

  @Get('limits')
  limits(@CurrentUser() u: JwtPayload) {
    return this.users.getLimits(u.sub);
  }

  @Post('telegram/link')
  async link(@CurrentUser() u: JwtPayload, @ZodBody(linkTelegramSchema) body: unknown) {
    const { telegramUserId } = body as { telegramUserId: string };
    await this.users.linkTelegram(u.sub, telegramUserId);
    const sent = await this.telegram.sendOtp({
      telegramUserId,
      userId: u.sub,
      purpose: 'LINK_TELEGRAM',
    });
    return { otpSent: sent };
  }

  @Post('telegram/verify')
  async verify(@CurrentUser() u: JwtPayload, @ZodBody(verifyOtpSchema) body: unknown) {
    const input = body as { telegramUserId: string; code: string };
    const ok = await this.telegram.verifyOtp({
      telegramUserId: input.telegramUserId,
      code: input.code,
      purpose: 'LINK_TELEGRAM',
    });
    if (ok) {
      await this.users.linkTelegram(u.sub, input.telegramUserId);
    }
    return { verified: ok };
  }
}
