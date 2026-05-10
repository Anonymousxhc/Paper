import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class WatchlistsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  list(userId: string) {
    return this.prisma.watchlist.findMany({
      where: { userId },
      orderBy: { sortOrder: 'asc' },
      include: {
        items: {
          include: { symbol: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
  }

  async create(userId: string, name: string) {
    const limits = await this.users.getLimits(userId);
    const count = await this.prisma.watchlist.count({ where: { userId } });
    if (count >= limits.maxWatchlists) {
      throw new BadRequestException(
        `Your plan allows a maximum of ${limits.maxWatchlists} watchlists.`,
      );
    }
    return this.prisma.watchlist.create({ data: { userId, name, sortOrder: count } });
  }

  async addItem(userId: string, watchlistId: string, symbol: string, exchange: string) {
    const wl = await this.prisma.watchlist.findFirst({
      where: { id: watchlistId, userId },
      include: { _count: { select: { items: true } } },
    });
    if (!wl) throw new NotFoundException();
    const limits = await this.users.getLimits(userId);
    if (wl._count.items >= limits.maxSymbolsPerWatchlist) {
      throw new BadRequestException(
        `This watchlist is full (max ${limits.maxSymbolsPerWatchlist} symbols on your plan).`,
      );
    }
    const sym = await this.prisma.symbol.findFirst({
      where: { tradingSymbol: symbol, exchange: exchange as 'NSE' | 'BSE' | 'NFO' | 'MCX' },
    });
    if (!sym) throw new NotFoundException('Symbol not found in master');
    return this.prisma.watchlistItem.upsert({
      where: { watchlistId_symbolId: { watchlistId, symbolId: sym.id } },
      create: { watchlistId, symbolId: sym.id, sortOrder: wl._count.items },
      update: {},
    });
  }

  async removeItem(userId: string, watchlistId: string, itemId: string) {
    const wl = await this.prisma.watchlist.findFirst({ where: { id: watchlistId, userId } });
    if (!wl) throw new NotFoundException();
    return this.prisma.watchlistItem.delete({ where: { id: itemId } });
  }

  async delete(userId: string, id: string) {
    const wl = await this.prisma.watchlist.findFirst({ where: { id, userId } });
    if (!wl) throw new NotFoundException();
    return this.prisma.watchlist.delete({ where: { id } });
  }
}
