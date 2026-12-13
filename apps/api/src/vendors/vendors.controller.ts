import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../common/guards/auth.guard';
import { type AuthUserPayload, CurrentUser } from '../common/decorators/auth.decorators';
import { VendorsService } from './vendors.service';
import {
  AssignEventVendorDto,
  CreateBudgetItemDto,
  CreateExpenseDto,
  CreateVendorDto,
  MarketplaceEnquiryDto,
  UpdateEventVendorDto,
  UpdateExpenseDto,
  VendorPortalQuoteDto,
} from './dto/vendors.dto';

@ApiTags('Vendors, Quotations, Budget, Vendor Portal & Marketplace')
@Controller()
export class VendorsController {
  constructor(private readonly vendorsService: VendorsService) {}

  @Get('orgs/:orgId/vendors')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  listOrgVendors(@CurrentUser() user: AuthUserPayload, @Param('orgId') orgId: string) {
    return this.vendorsService.listOrgVendors(user.sub, orgId);
  }

  @Post('orgs/:orgId/vendors')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  createOrgVendor(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Body() dto: CreateVendorDto,
  ) {
    return this.vendorsService.createOrgVendor(user.sub, user.name, orgId, dto);
  }

  @Patch('orgs/:orgId/vendors/:vendorId/listing')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  toggleListing(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Param('vendorId') vendorId: string,
    @Body('publicListed') publicListed: boolean,
  ) {
    return this.vendorsService.toggleMarketplaceListing(user.sub, orgId, vendorId, Boolean(publicListed));
  }

  @Delete('orgs/:orgId/vendors/:vendorId')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  deleteOrgVendor(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Param('vendorId') vendorId: string,
  ) {
    return this.vendorsService.deleteOrgVendor(user.sub, orgId, vendorId);
  }

  @Get('events/:eventId/vendors')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  listEventVendors(@CurrentUser() user: AuthUserPayload, @Param('eventId') eventId: string) {
    return this.vendorsService.listEventVendors(user.sub, eventId);
  }

  @Post('events/:eventId/vendors')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  assignEventVendor(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: AssignEventVendorDto,
  ) {
    return this.vendorsService.assignEventVendor(user.sub, user.name, eventId, dto);
  }

  @Patch('events/:eventId/vendors/:assignmentId')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  updateEventVendor(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('assignmentId') assignmentId: string,
    @Body() dto: UpdateEventVendorDto,
  ) {
    return this.vendorsService.updateEventVendor(user.sub, user.name, eventId, assignmentId, dto);
  }

  @Get('events/:eventId/budgets')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  getBudgetSummary(@CurrentUser() user: AuthUserPayload, @Param('eventId') eventId: string) {
    return this.vendorsService.getEventBudgetSummary(user.sub, eventId);
  }

  @Post('events/:eventId/budgets')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  createBudgetItem(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: CreateBudgetItemDto,
  ) {
    return this.vendorsService.createBudgetItem(user.sub, user.name, eventId, dto);
  }

  @Post('events/:eventId/expenses')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  createExpense(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: CreateExpenseDto,
  ) {
    return this.vendorsService.createExpense(user.sub, user.name, eventId, dto);
  }

  @Patch('events/:eventId/expenses/:expenseId')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  updateExpense(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
    @Body() dto: UpdateExpenseDto,
  ) {
    return this.vendorsService.updateExpense(user.sub, user.name, eventId, expenseId, dto);
  }

  @Delete('events/:eventId/expenses/:expenseId')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  deleteExpense(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('expenseId') expenseId: string,
  ) {
    return this.vendorsService.deleteExpense(user.sub, eventId, expenseId);
  }

  // Restricted Vendor Portal (token-scoped)
  @Get('public/vendor-portal/:token')
  getVendorPortal(@Param('token') token: string) {
    return this.vendorsService.getVendorPortal(token);
  }

  @Post('public/vendor-portal/:token/assignments/:assignmentId/quote')
  submitVendorQuote(
    @Param('token') token: string,
    @Param('assignmentId') assignmentId: string,
    @Body() dto: VendorPortalQuoteDto,
  ) {
    return this.vendorsService.submitVendorPortalQuote(token, assignmentId, dto);
  }

  // Evnzara Market (Verified Vendor Discovery & Booking Enquiries)
  @Get('public/marketplace')
  listMarketplace(
    @Query('category') category?: string,
    @Query('city') city?: string,
    @Query('q') q?: string,
  ) {
    return this.vendorsService.listMarketplaceVendors(category, city, q);
  }

  @Post('public/marketplace/:vendorId/enquire')
  enquireMarketplace(
    @Param('vendorId') vendorId: string,
    @Body() dto: MarketplaceEnquiryDto,
  ) {
    return this.vendorsService.submitMarketplaceEnquiry(vendorId, dto);
  }
}
