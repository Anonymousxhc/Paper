import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import * as argon2 from 'argon2';
import { PrismaService } from '../../prisma/prisma.service';

type OtpPurpose = 'SIGNUP' | 'LOGIN_2FA' | 'PASSWORD_RESET' | 'LINK_TELEGRAM';

/**
 * Sends messages and OTPs via the Telegram Bot.
 *
 * The API talks to the bot service over HTTP. The bot service (apps/bot)
 * holds the long-polling connection to Telegram. A shared `BOT_INTERNAL_SECRET`
 * header prevents arbitrary callers from triggering messages.
 *
 * If the bot service is unreachable, we fall back to Telegram's HTTP API
 * directly using TELEGRAM_BOT_TOKEN. Messages still go through, but the bot
 * will not be able to handle replies from that message.
 */
@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);

  constructor(private readonly prisma: PrismaService) {}

  private otpLength = 6;

  async sendOtp(params: {
    telegramUserId: string;
    userId?: string;
    purpose: OtpPurpose;
  }): Promise<boolean> {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = await argon2.hash(code);
    await this.prisma.telegramOtp.create({
      data: {
        telegramUserId: params.telegramUserId,
        userId: params.userId,
        codeHash,
        purpose: params.purpose,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });
    const ok = await this.sendMessage(
      params.telegramUserId,
      `Your AkatsukiX verification code is: ${code}\n\nIt expires in 10 minutes. Do not share this code with anyone.`,
    );
    return ok;
  }

  async verifyOtp(params: {
    telegramUserId: string;
    code: string;
    purpose: OtpPurpose;
  }): Promise<boolean> {
    const otp = await this.prisma.telegramOtp.findFirst({
      where: {
        telegramUserId: params.telegramUserId,
        purpose: params.purpose,
        consumed: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!otp) return false;
    if (otp.attempts >= 5) return false;
    const ok = await argon2.verify(otp.codeHash, params.code);
    await this.prisma.telegramOtp.update({
      where: { id: otp.id },
      data: {
        attempts: otp.attempts + 1,
        consumed: ok,
      },
    });
    return ok;
  }

  async sendMessage(telegramUserId: string, text: string): Promise<boolean> {
    // Prefer the bot service so that replies land in grammY.
    const botUrl = process.env.BOT_INTERNAL_URL ?? `http://localhost:${process.env.BOT_PORT ?? 4100}`;
    const secret = process.env.BOT_INTERNAL_SECRET ?? '';
    try {
      await axios.post(
        `${botUrl}/internal/send`,
        { chatId: telegramUserId, text },
        { headers: { 'x-internal-secret': secret }, timeout: 5000 },
      );
      return true;
    } catch (err) {
      this.logger.warn(`Bot service unreachable, falling back to Telegram HTTP API: ${String(err)}`);
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) {
      this.logger.error('TELEGRAM_BOT_TOKEN not set — cannot send message.');
      return false;
    }
    try {
      await axios.post(
        `https://api.telegram.org/bot${token}/sendMessage`,
        { chat_id: telegramUserId, text },
        { timeout: 8000 },
      );
      return true;
    } catch (err) {
      this.logger.error(`Failed to send Telegram message: ${String(err)}`);
      return false;
    }
  }
}
