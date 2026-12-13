import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../common/guards/auth.guard';
import { type AuthUserPayload, CurrentUser } from '../common/decorators/auth.decorators';
import { InsightsService } from './insights.service';

@ApiTags('Evnzara Insights (Analytics & Predictive Signals)')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class InsightsController {
  constructor(private readonly insightsService: InsightsService) {}

  @Get('orgs/:orgId/insights')
  orgInsights(@CurrentUser() user: AuthUserPayload, @Param('orgId') orgId: string) {
    return this.insightsService.getOrgInsights(user.sub, orgId);
  }

  @Get('events/:eventId/insights')
  eventInsights(@CurrentUser() user: AuthUserPayload, @Param('eventId') eventId: string) {
    return this.insightsService.getEventInsights(user.sub, eventId);
  }
}
