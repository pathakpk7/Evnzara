import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../common/guards/auth.guard';
import { type AuthUserPayload, CurrentUser } from '../common/decorators/auth.decorators';
import { OrgsService } from './orgs.service';
import {
  AddMemberDto,
  ChangePlanDto,
  CreateOrgDto,
  UpdateMemberRoleDto,
  UpdateOrgDto,
} from './dto/orgs.dto';

@ApiTags('Organizations, Billing, Tasks, Finance & Audit')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('orgs')
export class OrgsController {
  constructor(private readonly orgsService: OrgsService) {}

  @Get()
  list(@CurrentUser() user: AuthUserPayload) {
    return this.orgsService.listUserOrgs(user.sub);
  }

  @Post()
  create(@CurrentUser() user: AuthUserPayload, @Body() dto: CreateOrgDto) {
    return this.orgsService.createOrg(user.sub, dto);
  }

  @Get(':orgId')
  detail(@CurrentUser() user: AuthUserPayload, @Param('orgId') orgId: string) {
    return this.orgsService.getOrgDetail(user.sub, orgId);
  }

  @Patch(':orgId')
  update(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Body() dto: UpdateOrgDto,
  ) {
    return this.orgsService.updateOrg(user.sub, user.name, orgId, dto);
  }

  @Post(':orgId/members')
  addMember(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Body() dto: AddMemberDto,
  ) {
    return this.orgsService.addMember(user.sub, user.name, orgId, dto);
  }

  @Patch(':orgId/members/:memberId')
  updateMemberRole(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Param('memberId') memberId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.orgsService.updateMemberRole(user.sub, user.name, orgId, memberId, dto);
  }

  @Post(':orgId/billing/plan')
  changePlan(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Body() dto: ChangePlanDto,
  ) {
    return this.orgsService.changePlan(user.sub, user.name, orgId, dto);
  }

  @Get(':orgId/tasks')
  listTasks(@CurrentUser() user: AuthUserPayload, @Param('orgId') orgId: string) {
    return this.orgsService.listOrgTasks(user.sub, orgId);
  }

  @Get(':orgId/finance')
  listFinance(@CurrentUser() user: AuthUserPayload, @Param('orgId') orgId: string) {
    return this.orgsService.listOrgFinance(user.sub, orgId);
  }

  @Get(':orgId/notifications')
  listNotifications(@CurrentUser() user: AuthUserPayload, @Param('orgId') orgId: string) {
    return this.orgsService.listNotifications(user.sub, orgId);
  }

  @Post(':orgId/notifications/read-all')
  markRead(@CurrentUser() user: AuthUserPayload, @Param('orgId') orgId: string) {
    return this.orgsService.markAllNotificationsRead(user.sub, orgId);
  }

  @Get(':orgId/audit-logs')
  listAuditLogs(@CurrentUser() user: AuthUserPayload, @Param('orgId') orgId: string) {
    return this.orgsService.listAuditLogs(user.sub, orgId);
  }

  @Get(':orgId/attention')
  getAttention(@CurrentUser() user: AuthUserPayload, @Param('orgId') orgId: string) {
    return this.orgsService.getAttentionRadar(user.sub, orgId);
  }
}
