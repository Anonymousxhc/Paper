import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { AdminModule } from './modules/admin/admin.module';
import { PlansModule } from './modules/plans/plans.module';
import { SymbolsModule } from './modules/symbols/symbols.module';
import { WatchlistsModule } from './modules/watchlists/watchlists.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PortfolioModule } from './modules/portfolio/portfolio.module';
import { TelegramModule } from './modules/telegram/telegram.module';
import { MarketDataModule } from './modules/market-data/market-data.module';
import { FyersModule } from './modules/fyers/fyers.module';
import { HealthModule } from './modules/health/health.module';
import { JournalModule } from './modules/journal/journal.module';
import { LeaderboardModule } from './modules/leaderboard/leaderboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    PrismaModule,
    RedisModule,
    AuthModule,
    UsersModule,
    AdminModule,
    PlansModule,
    SymbolsModule,
    WatchlistsModule,
    OrdersModule,
    PortfolioModule,
    TelegramModule,
    MarketDataModule,
    FyersModule,
    HealthModule,
    JournalModule,
    LeaderboardModule,
  ],
})
export class AppModule {}
