import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../common/guards/auth.guard';
import { type AuthUserPayload, CurrentUser } from '../common/decorators/auth.decorators';
import { AiService } from './ai.service';
import { AiAssistDto, ApplyAiSessionDto, OrgAiQueryDto } from './dto/ai.dto';

@ApiTags('Evnzara AI Co-Pilot & Natural-Language Intelligence')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('events/:eventId/ai/sessions')
  listSessions(@CurrentUser() user: AuthUserPayload, @Param('eventId') eventId: string) {
    return this.aiService.listSessions(user.sub, eventId);
  }

  @Post('events/:eventId/ai/assist')
  assist(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: AiAssistDto,
  ) {
    return this.aiService.generateAssistance(user.sub, user.name, eventId, dto);
  }

  @Post('events/:eventId/ai/apply')
  apply(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: ApplyAiSessionDto,
  ) {
    return this.aiService.applySessionToEvent(user.sub, user.name, eventId, dto.sessionId);
  }

  @Post('orgs/:orgId/ai/query')
  orgQuery(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Body() dto: OrgAiQueryDto,
  ) {
    return this.aiService.queryOrganizationIntelligence(user.sub, user.name, orgId, dto.question);
  }
}
