import { Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '@akatsukix/shared';
import { OrdersService } from './orders.service';
import { ZodBody } from '../../common/zod.pipe';
import { placeOrderSchema } from '@akatsukix/shared';

@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  place(@CurrentUser() u: JwtPayload, @ZodBody(placeOrderSchema) body: unknown) {
    return this.orders.place(u.sub, body as Parameters<OrdersService['place']>[1]);
  }

  @Get()
  list(@CurrentUser() u: JwtPayload, @Query('status') status?: string) {
    return this.orders.list(u.sub, status);
  }

  @Get('trades')
  trades(@CurrentUser() u: JwtPayload) {
    return this.orders.trades(u.sub);
  }

  @Delete(':id')
  cancel(@CurrentUser() u: JwtPayload, @Param('id') id: string) {
    return this.orders.cancel(u.sub, id);
  }
}
