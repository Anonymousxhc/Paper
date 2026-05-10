import { Module } from '@nestjs/common';
import { MarketDataGateway } from './market-data.gateway';
import { MarketDataController } from './market-data.controller';
import { FyersModule } from '../fyers/fyers.module';
import { OrdersModule } from '../orders/orders.module';

@Module({
  imports: [FyersModule, OrdersModule],
  controllers: [MarketDataController],
  providers: [MarketDataGateway],
})
export class MarketDataModule {}
