import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import type { JwtPayload } from '@akatsukix/shared';
import { loginSchema, signupSchema, verifyOtpSchema } from '@akatsukix/shared';
import { ZodBody } from '../../common/zod.pipe';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('signup')
  signup(@ZodBody(signupSchema) body: unknown) {
    // body has been parsed+validated by ZodBody
    return this.auth.signup(body as Parameters<AuthService['signup']>[0]);
  }

  @Post('verify-telegram')
  verify(@ZodBody(verifyOtpSchema) body: unknown) {
    return this.auth.verifySignupOtp(body as Parameters<AuthService['verifySignupOtp']>[0]);
  }

  @Post('login')
  login(@ZodBody(loginSchema) body: unknown, @Req() req: Request) {
    return this.auth.login(body as Parameters<AuthService['login']>[0], {
      ip: req.ip,
      userAgent: req.headers['user-agent'] ?? undefined,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: JwtPayload) {
    return this.auth.me(user.sub);
  }
}
