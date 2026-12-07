import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PublicService } from './public.service';
import {
  ConfirmPublicOrderDto,
  CreatePublicOrderDto,
  PublicRsvpDto,
} from './dto/public.dto';

@ApiTags('Public Guest Microsite (/e/[slug])')
@Controller('public/events/:slug')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get()
  getEvent(@Param('slug') slug: string) {
    return this.publicService.getPublicEvent(slug);
  }

  @Post('rsvp')
  submitRsvp(@Param('slug') slug: string, @Body() dto: PublicRsvpDto) {
    return this.publicService.submitRsvp(slug, dto);
  }

  @Post('orders')
  createOrder(@Param('slug') slug: string, @Body() dto: CreatePublicOrderDto) {
    return this.publicService.createTicketOrder(slug, dto);
  }

  @Post('orders/confirm')
  confirmOrder(@Param('slug') slug: string, @Body() dto: ConfirmPublicOrderDto) {
    return this.publicService.confirmTicketOrder(slug, dto);
  }
}
