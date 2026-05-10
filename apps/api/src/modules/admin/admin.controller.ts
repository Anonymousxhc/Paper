import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '@akatsukix/shared';
import { UserRole, adminBroadcastSchema, adminFlagOverrideSchema, adminUpdateUserSchema } from '@akatsukix/shared';
import { AdminService } from './admin.service';
import { ZodBody } from '../../common/zod.pipe';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('stats')
  stats() {
    return this.admin.stats();
  }

  @Get('users')
  listUsers(
    @Query('q') q?: string,
    @Query('status') status?: string,
    @Query('plan') plan?: string,
    @Query('take') take?: string,
    @Query('skip') skip?: string,
  ) {
    return this.admin.listUsers({
      q,
      status,
      plan,
      take: take ? Number(take) : 50,
      skip: skip ? Number(skip) : 0,
    });
  }

  @Get('users/:id')
  user(@Param('id') id: string) {
    return this.admin.userDetail(id);
  }

  @Post('users/:id')
  updateUser(
    @Param('id') id: string,
    @ZodBody(adminUpdateUserSchema) body: unknown,
    @CurrentUser() actor: JwtPayload,
  ) {
    return this.admin.updateUser(id, body as Parameters<AdminService['updateUser']>[1], actor.sub);
  }

  @Post('users/:id/approve')
  approve(@Param('id') id: string, @CurrentUser() actor: JwtPayload) {
    return this.admin.approve(id, actor.sub);
  }

  @Post('users/:id/reject')
  reject(
    @Param('id') id: string,
    @Body('reason') reason: string | undefined,
    @CurrentUser() actor: JwtPayload,
  ) {
    return this.admin.reject(id, reason, actor.sub);
  }

  @Post('users/:id/reset-password')
  resetPassword(@Param('id') id: string, @CurrentUser() actor: JwtPayload) {
    return this.admin.resetPassword(id, actor.sub);
  }

  @Post('users/:id/reset-portfolio')
  resetPortfolio(@Param('id') id: string, @CurrentUser() actor: JwtPayload) {
    return this.admin.resetPortfolio(id, actor.sub);
  }

  @Post('flags/override')
  override(
    @ZodBody(adminFlagOverrideSchema) body: unknown,
    @CurrentUser() actor: JwtPayload,
  ) {
    return this.admin.applyFlagOverride(
      body as Parameters<AdminService['applyFlagOverride']>[0],
      actor.sub,
    );
  }

  @Post('announcements')
  announce(@ZodBody(adminBroadcastSchema) body: unknown, @CurrentUser() actor: JwtPayload) {
    return this.admin.broadcast(
      body as Parameters<AdminService['broadcast']>[0],
      actor.sub,
    );
  }

  @Get('audit')
  audit(@Query('take') take?: string) {
    return this.admin.auditTail(take ? Number(take) : 100);
  }
}
