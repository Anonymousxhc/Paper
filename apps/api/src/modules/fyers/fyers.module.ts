import { Module } from '@nestjs/common';
import { FyersService } from './fyers.service';
import { FyersController } from './fyers.controller';

@Module({
  controllers: [FyersController],
  providers: [FyersService],
  exports: [FyersService],
})
export class FyersModule {}
