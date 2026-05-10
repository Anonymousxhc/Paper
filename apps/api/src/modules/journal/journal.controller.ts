import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '@akatsukix/shared';
import { JournalService } from './journal.service';

@UseGuards(JwtAuthGuard)
@Controller('journal')
export class JournalController {
  constructor(private readonly journal: JournalService) {}

  @Get()
  list(@CurrentUser() u: JwtPayload) {
    return this.journal.list(u.sub);
  }

  @Post()
  create(
    @CurrentUser() u: JwtPayload,
    @Body() body: { title: string; content: string; tags?: string[]; tradeDate?: string },
  ) {
    return this.journal.create(u.sub, {
      ...body,
      tradeDate: body.tradeDate ? new Date(body.tradeDate) : undefined,
    });
  }

  @Put(':id')
  update(
    @CurrentUser() u: JwtPayload,
    @Param('id') id: string,
    @Body() body: { title?: string; content?: string; tags?: string[] },
  ) {
    return this.journal.update(u.sub, id, body);
  }

  @Delete(':id')
  remove(@CurrentUser() u: JwtPayload, @Param('id') id: string) {
    return this.journal.remove(u.sub, id);
  }
}
