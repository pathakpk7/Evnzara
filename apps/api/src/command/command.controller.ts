import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../common/guards/auth.guard';
import { type AuthUserPayload, CurrentUser } from '../common/decorators/auth.decorators';
import { CommandService } from './command.service';
import { CreateIncidentDto, ScanCheckInDto, UpdateIncidentDto } from './dto/command.dto';

@ApiTags('Evnzara Command (Live Check-in & Operations)')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('events/:eventId')
export class CommandController {
  constructor(private readonly commandService: CommandService) {}

  @Get('checkin/stats')
  getStats(@CurrentUser() user: AuthUserPayload, @Param('eventId') eventId: string) {
    return this.commandService.getCheckInStats(user.sub, eventId);
  }

  @Post('checkin/scan')
  scan(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: ScanCheckInDto,
  ) {
    return this.commandService.scanPass(user.sub, user.name, eventId, dto);
  }

  @Post('incidents')
  createIncident(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: CreateIncidentDto,
  ) {
    return this.commandService.createIncident(user.sub, user.name, eventId, dto);
  }

  @Patch('incidents/:incidentId')
  updateIncident(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('incidentId') incidentId: string,
    @Body() dto: UpdateIncidentDto,
  ) {
    return this.commandService.updateIncident(user.sub, eventId, incidentId, dto);
  }
}
