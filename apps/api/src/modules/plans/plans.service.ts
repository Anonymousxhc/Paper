import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PlansService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.plan.findMany({ where: { isActive: true }, orderBy: { priceMonthlyInr: 'asc' } });
  }

  get(code: string) {
    return this.prisma.plan.findUnique({ where: { code } });
  }
}
