import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/guards/roles.guard';
import { UserRole } from '@akatsukix/shared';
import { FyersService } from './fyers.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin/fyers')
export class FyersController {
  constructor(private readonly fyers: FyersService) {}

  @Get('auth-url')
  authUrl() {
    return { url: this.fyers.authUrl() };
  }

  @Post('token')
  exchange(@Body('authCode') authCode: string) {
    return this.fyers.exchangeAuthCode(authCode).then(() => ({ ok: true }));
  }
}
