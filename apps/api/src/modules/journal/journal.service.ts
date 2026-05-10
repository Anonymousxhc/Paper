import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { FEATURE_FLAGS } from '@akatsukix/shared';

@Injectable()
export class JournalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  private async requireFlag(userId: string) {
    const flags = await this.users.getEffectiveFlags(userId);
    if (!flags[FEATURE_FLAGS.TRADING_JOURNAL])
      throw new BadRequestException('Trading journal is not available on your plan.');
  }

  async list(userId: string) {
    await this.requireFlag(userId);
    return this.prisma.journalEntry.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  async create(
    userId: string,
    input: { title: string; content: string; tags?: string[]; tradeDate?: Date },
  ) {
    await this.requireFlag(userId);
    return this.prisma.journalEntry.create({
      data: {
        userId,
        title: input.title,
        content: input.content,
        tags: input.tags ?? [],
        tradeDate: input.tradeDate ?? null,
      },
    });
  }

  async update(userId: string, id: string, input: Partial<{ title: string; content: string; tags: string[] }>) {
    await this.requireFlag(userId);
    const ex = await this.prisma.journalEntry.findFirst({ where: { id, userId } });
    if (!ex) throw new NotFoundException();
    return this.prisma.journalEntry.update({ where: { id }, data: input });
  }

  async remove(userId: string, id: string) {
    await this.requireFlag(userId);
    const ex = await this.prisma.journalEntry.findFirst({ where: { id, userId } });
    if (!ex) throw new NotFoundException();
    return this.prisma.journalEntry.delete({ where: { id } });
  }
}
