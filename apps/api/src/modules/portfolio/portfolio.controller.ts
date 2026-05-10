import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '@akatsukix/shared';
import { PortfolioService } from './portfolio.service';

@UseGuards(JwtAuthGuard)
@Controller('portfolio')
export class PortfolioController {
  constructor(private readonly portfolio: PortfolioService) {}

  @Get('summary')
  summary(@CurrentUser() u: JwtPayload) {
    return this.portfolio.summary(u.sub);
  }

  @Get('positions')
  positions(@CurrentUser() u: JwtPayload) {
    return this.portfolio.positions(u.sub);
  }

  @Get('holdings')
  holdings(@CurrentUser() u: JwtPayload) {
    return this.portfolio.holdings(u.sub);
  }

  @Get('funds')
  funds(@CurrentUser() u: JwtPayload) {
    return this.portfolio.funds(u.sub);
  }

  @Post('reset')
  reset(@CurrentUser() u: JwtPayload) {
    return this.portfolio.resetSelf(u.sub);
  }
}
