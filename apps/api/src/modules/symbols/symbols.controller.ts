import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SymbolsService } from './symbols.service';

@UseGuards(JwtAuthGuard)
@Controller('symbols')
export class SymbolsController {
  constructor(private readonly symbols: SymbolsService) {}

  @Get('search')
  search(@Query('q') q = '', @Query('segment') segment?: string) {
    if (!q || q.length < 1) return [];
    return this.symbols.search(q, segment);
  }

  @Get('options-chain')
  chain(@Query('underlying') underlying: string, @Query('expiry') expiry?: string) {
    return this.symbols.optionsChain(underlying, expiry ? new Date(expiry) : undefined);
  }
}
