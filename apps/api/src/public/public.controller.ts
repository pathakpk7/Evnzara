import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { memoryStorage } from 'multer';
import { PublicService } from './public.service';
import {
  ConfirmPublicOrderDto,
  CreatePublicOrderDto,
  PublicRsvpDto,
} from './dto/public.dto';

@ApiTags('Public Guest Microsite (/e/[slug])')
@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get('discover')
  discover(
    @Query('q') q?: string,
    @Query('city') city?: string,
    @Query('category') category?: string,
  ) {
    return this.publicService.discoverEvents({ q, city, category });
  }

  @Get('events/:slug')
  getEvent(@Param('slug') slug: string, @Query('code') code?: string) {
    return this.publicService.getPublicEvent(slug, code);
  }

  @Get('events/:slug/calendar.ics')
  async getCalendar(
    @Param('slug') slug: string,
    @Query('code') code: string | undefined,
    @Res() res: Response,
  ) {
    const ics = await this.publicService.getCalendarIcs(slug, code);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${slug.replace(/[^a-z0-9-_]/gi, '') || 'event'}.ics"`);
    res.send(ics);
  }

  @Post('events/:slug/rsvp')
  submitRsvp(@Param('slug') slug: string, @Body() dto: PublicRsvpDto) {
    return this.publicService.submitRsvp(slug, dto);
  }

  @Post('events/:slug/memories/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadMemory(
    @Param('slug') slug: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('title') title?: string,
    @Body('caption') caption?: string,
    @Body('uploaderName') uploaderName?: string,
    @Body('code') code?: string,
  ) {
    return this.publicService.uploadGuestMemory(slug, file, { title, caption, uploaderName, code });
  }

  @Post('events/:slug/orders')
  createOrder(@Param('slug') slug: string, @Body() dto: CreatePublicOrderDto) {
    return this.publicService.createTicketOrder(slug, dto);
  }

  @Post('events/:slug/orders/confirm')
  confirmOrder(@Param('slug') slug: string, @Body() dto: ConfirmPublicOrderDto) {
    return this.publicService.confirmTicketOrder(slug, dto);
  }
}
