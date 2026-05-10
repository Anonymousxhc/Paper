import { Controller, Get, Module } from '@nestjs/common';

@Controller('health')
class HealthController {
  @Get()
  health() {
    return { ok: true, service: 'akatsukix-api', ts: Date.now() };
  }
}

@Module({ controllers: [HealthController] })
export class HealthModule {}
