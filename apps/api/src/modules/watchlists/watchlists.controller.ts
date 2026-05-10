import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '@akatsukix/shared';
import { WatchlistsService } from './watchlists.service';
import { ZodBody } from '../../common/zod.pipe';
import { watchlistCreateSchema, watchlistItemSchema } from '@akatsukix/shared';

@UseGuards(JwtAuthGuard)
@Controller('watchlists')
export class WatchlistsController {
  constructor(private readonly wl: WatchlistsService) {}

  @Get()
  list(@CurrentUser() u: JwtPayload) {
    return this.wl.list(u.sub);
  }

  @Post()
  create(@CurrentUser() u: JwtPayload, @ZodBody(watchlistCreateSchema) body: unknown) {
    const { name } = body as { name: string };
    return this.wl.create(u.sub, name);
  }

  @Post(':id/items')
  addItem(
    @CurrentUser() u: JwtPayload,
    @Param('id') id: string,
    @ZodBody(watchlistItemSchema) body: unknown,
  ) {
    const { symbol, exchange } = body as { symbol: string; exchange: string };
    return this.wl.addItem(u.sub, id, symbol, exchange);
  }

  @Delete(':id/items/:itemId')
  removeItem(
    @CurrentUser() u: JwtPayload,
    @Param('id') id: string,
    @Param('itemId') itemId: string,
  ) {
    return this.wl.removeItem(u.sub, id, itemId);
  }

  @Delete(':id')
  delete(@CurrentUser() u: JwtPayload, @Param('id') id: string) {
    return this.wl.delete(u.sub, id);
  }
}
