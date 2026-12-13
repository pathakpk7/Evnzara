import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../common/guards/auth.guard';
import { type AuthUserPayload, CurrentUser } from '../common/decorators/auth.decorators';
import { ConnectService } from './connect.service';
import {
  CreateGuestDto,
  CreateTicketTierDto,
  DispatchInvitationDto,
  UpdateGuestDto,
} from './dto/connect.dto';

@ApiTags('Evnzara Connect (Guests, Invitations, Tickets & Passes)')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('events/:eventId')
export class ConnectController {
  constructor(private readonly connectService: ConnectService) {}

  @Get('guests')
  listGuests(@CurrentUser() user: AuthUserPayload, @Param('eventId') eventId: string) {
    return this.connectService.listGuests(user.sub, eventId);
  }

  @Post('guests')
  createGuest(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: CreateGuestDto,
  ) {
    return this.connectService.createGuest(user.sub, eventId, dto);
  }

  @Patch('guests/:guestId')
  updateGuest(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('guestId') guestId: string,
    @Body() dto: UpdateGuestDto,
  ) {
    return this.connectService.updateGuest(user.sub, eventId, guestId, dto);
  }

  @Delete('guests/:guestId')
  deleteGuest(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('guestId') guestId: string,
  ) {
    return this.connectService.deleteGuest(user.sub, eventId, guestId);
  }

  @Post('invitations/dispatch')
  dispatchInvitation(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: DispatchInvitationDto,
  ) {
    return this.connectService.dispatchInvitation(user.sub, eventId, dto);
  }

  @Get('tickets')
  listTickets(@CurrentUser() user: AuthUserPayload, @Param('eventId') eventId: string) {
    return this.connectService.listTicketsAndOrders(user.sub, eventId);
  }

  @Post('tickets')
  createTicketTier(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: CreateTicketTierDto,
  ) {
    return this.connectService.createTicketTier(user.sub, eventId, dto);
  }

  @Get('passes/:passId/qr')
  getPassQr(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('passId') passId: string,
  ) {
    return this.connectService.getPassQrDataUrl(user.sub, eventId, passId);
  }

  @Post('orders/:orderId/refund')
  refundOrder(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('orderId') orderId: string,
  ) {
    return this.connectService.refundOrder(user.sub, user.name, eventId, orderId);
  }
}
