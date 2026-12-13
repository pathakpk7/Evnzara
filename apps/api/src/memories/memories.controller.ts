import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { AuthGuard } from '../common/guards/auth.guard';
import { type AuthUserPayload, CurrentUser } from '../common/decorators/auth.decorators';
import { MemoriesService } from './memories.service';
import { CreateMediaUrlDto, UpdateMediaModerationDto } from './dto/memories.dto';

@ApiTags('Evnzara Memories (Gallery & Media)')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('events/:eventId/memories')
export class MemoriesController {
  constructor(private readonly memoriesService: MemoriesService) {}

  @Get()
  list(@CurrentUser() user: AuthUserPayload, @Param('eventId') eventId: string) {
    return this.memoriesService.listEventMedia(user.sub, eventId);
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  upload(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('title') title?: string,
    @Body('caption') caption?: string,
    @Body('chapterId') chapterId?: string,
  ) {
    if (!file) throw new BadRequestException('Image file is required');
    return this.memoriesService.createFromUpload(
      user.sub,
      user.name,
      eventId,
      file,
      title,
      caption,
      chapterId,
    );
  }

  @Post()
  createByUrl(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: CreateMediaUrlDto,
  ) {
    return this.memoriesService.createFromUrl(user.sub, user.name, eventId, dto);
  }

  @Patch(':mediaId')
  moderate(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('mediaId') mediaId: string,
    @Body() dto: UpdateMediaModerationDto,
  ) {
    return this.memoriesService.moderateMedia(user.sub, eventId, mediaId, dto);
  }

  @Delete(':mediaId')
  remove(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('mediaId') mediaId: string,
  ) {
    return this.memoriesService.deleteMedia(user.sub, eventId, mediaId);
  }
}
