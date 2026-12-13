import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../common/guards/auth.guard';
import { type AuthUserPayload, CurrentUser } from '../common/decorators/auth.decorators';
import { ClientsService } from './clients.service';
import {
  AddCommunicationDto,
  CreateClientDto,
  CreateClientInvoiceDto,
  CreateProposalDto,
  RecordClientPaymentDto,
  UpdateClientDto,
} from './dto/clients.dto';

@ApiTags('Client CRM & Portal')
@Controller()
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get('orgs/:orgId/clients')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  list(@CurrentUser() user: AuthUserPayload, @Param('orgId') orgId: string) {
    return this.clientsService.listClients(user.sub, orgId);
  }

  @Post('orgs/:orgId/clients')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  create(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Body() dto: CreateClientDto,
  ) {
    return this.clientsService.createClient(user.sub, user.name, orgId, dto);
  }

  @Get('orgs/:orgId/clients/:clientId')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  detail(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Param('clientId') clientId: string,
  ) {
    return this.clientsService.getClientDetail(user.sub, orgId, clientId);
  }

  @Patch('orgs/:orgId/clients/:clientId')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  update(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Param('clientId') clientId: string,
    @Body() dto: UpdateClientDto,
  ) {
    return this.clientsService.updateClient(user.sub, user.name, orgId, clientId, dto);
  }

  @Delete('orgs/:orgId/clients/:clientId')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  remove(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Param('clientId') clientId: string,
  ) {
    return this.clientsService.deleteClient(user.sub, orgId, clientId);
  }

  @Post('orgs/:orgId/clients/:clientId/communications')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  addComm(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Param('clientId') clientId: string,
    @Body() dto: AddCommunicationDto,
  ) {
    return this.clientsService.addCommunication(user.sub, user.name, orgId, clientId, dto);
  }

  @Post('orgs/:orgId/clients/:clientId/proposals')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  createProposal(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Param('clientId') clientId: string,
    @Body() dto: CreateProposalDto,
  ) {
    return this.clientsService.createProposal(user.sub, user.name, orgId, clientId, dto);
  }

  @Post('orgs/:orgId/clients/:clientId/invoices')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  createInvoice(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Param('clientId') clientId: string,
    @Body() dto: CreateClientInvoiceDto,
  ) {
    return this.clientsService.createClientInvoice(user.sub, user.name, orgId, clientId, dto);
  }

  @Post('orgs/:orgId/client-invoices/:invoiceId/payments')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  recordPayment(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Param('invoiceId') invoiceId: string,
    @Body() dto: RecordClientPaymentDto,
  ) {
    return this.clientsService.recordClientPayment(user.sub, user.name, orgId, invoiceId, dto);
  }

  // Public Restricted Client Portal
  @Get('public/client-portal/:token')
  getPortal(@Param('token') token: string) {
    return this.clientsService.getClientPortal(token);
  }

  @Post('public/client-portal/:token/proposals/:proposalId/respond')
  respondPortal(
    @Param('token') token: string,
    @Param('proposalId') proposalId: string,
    @Body('decision') decision: 'APPROVED' | 'REJECTED',
  ) {
    return this.clientsService.respondToProposalInPortal(token, proposalId, decision);
  }
}
