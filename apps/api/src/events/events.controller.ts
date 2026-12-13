import {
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
import { EventsService } from './events.service';
import {
  AddEventMemberDto,
  CreateAnnouncementDto,
  CreateChapterDto,
  CreateEventDocumentDto,
  CreateEventDto,
  CreateRunOfShowDto,
  CreateTaskCommentDto,
  CreateTaskDto,
  UpdateEventDto,
  UpdateRunOfShowDto,
  UpdateTaskDto,
} from './dto/events.dto';

@ApiTags('Evnzara Studio (Events, Chapters, Tasks, Run-of-Show & Docs)')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get('orgs/:orgId/events')
  listOrgEvents(@CurrentUser() user: AuthUserPayload, @Param('orgId') orgId: string) {
    return this.eventsService.listOrgEvents(user.sub, orgId);
  }

  @Post('orgs/:orgId/events')
  createEvent(
    @CurrentUser() user: AuthUserPayload,
    @Param('orgId') orgId: string,
    @Body() dto: CreateEventDto,
  ) {
    return this.eventsService.createEvent(user.sub, user.name, orgId, dto);
  }

  @Get('events/:eventId')
  getEvent(@CurrentUser() user: AuthUserPayload, @Param('eventId') eventId: string) {
    return this.eventsService.getEventWorkspace(user.sub, eventId);
  }

  @Patch('events/:eventId')
  updateEvent(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: UpdateEventDto,
  ) {
    return this.eventsService.updateEvent(user.sub, user.name, eventId, dto);
  }

  @Delete('events/:eventId')
  deleteEvent(@CurrentUser() user: AuthUserPayload, @Param('eventId') eventId: string) {
    return this.eventsService.deleteEvent(user.sub, eventId);
  }

  @Post('events/:eventId/chapters')
  createChapter(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: CreateChapterDto,
  ) {
    return this.eventsService.createChapter(user.sub, eventId, dto);
  }

  @Delete('events/:eventId/chapters/:chapterId')
  deleteChapter(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('chapterId') chapterId: string,
  ) {
    return this.eventsService.deleteChapter(user.sub, eventId, chapterId);
  }

  @Get('events/:eventId/tasks')
  listTasks(@CurrentUser() user: AuthUserPayload, @Param('eventId') eventId: string) {
    return this.eventsService.listTasks(user.sub, eventId);
  }

  @Post('events/:eventId/tasks')
  createTask(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.eventsService.createTask(user.sub, user.name, eventId, dto);
  }

  @Patch('events/:eventId/tasks/:taskId')
  updateTask(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('taskId') taskId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.eventsService.updateTask(user.sub, user.name, eventId, taskId, dto);
  }

  @Post('events/:eventId/tasks/:taskId/comments')
  addComment(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('taskId') taskId: string,
    @Body() dto: CreateTaskCommentDto,
  ) {
    return this.eventsService.addTaskComment(user.sub, user.name, eventId, taskId, dto);
  }

  @Delete('events/:eventId/tasks/:taskId')
  deleteTask(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('taskId') taskId: string,
  ) {
    return this.eventsService.deleteTask(user.sub, eventId, taskId);
  }

  @Post('events/:eventId/run-of-show')
  createRunOfShow(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: CreateRunOfShowDto,
  ) {
    return this.eventsService.createRunOfShow(user.sub, eventId, dto);
  }

  @Patch('events/:eventId/run-of-show/:itemId')
  updateRunOfShow(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateRunOfShowDto,
  ) {
    return this.eventsService.updateRunOfShow(user.sub, eventId, itemId, dto);
  }

  @Delete('events/:eventId/run-of-show/:itemId')
  deleteRunOfShow(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('itemId') itemId: string,
  ) {
    return this.eventsService.deleteRunOfShow(user.sub, eventId, itemId);
  }

  @Post('events/:eventId/documents')
  addDocument(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: CreateEventDocumentDto,
  ) {
    return this.eventsService.addDocument(user.sub, user.name, eventId, dto);
  }

  @Post('events/:eventId/documents/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 15 * 1024 * 1024 },
    }),
  )
  uploadDocument(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('title') title?: string,
    @Body('docType') docType?: string,
  ) {
    return this.eventsService.uploadDocument(user.sub, user.name, eventId, file, {
      title,
      docType,
    });
  }

  @Post('events/:eventId/cover/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadCover(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.eventsService.uploadCoverImage(user.sub, user.name, eventId, file);
  }

  @Post('events/:eventId/announcements')
  createAnnouncement(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: CreateAnnouncementDto,
  ) {
    return this.eventsService.createAnnouncement(user.sub, user.name, eventId, dto);
  }

  @Delete('events/:eventId/announcements/:annId')
  deleteAnnouncement(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('annId') annId: string,
  ) {
    return this.eventsService.deleteAnnouncement(user.sub, eventId, annId);
  }

  @Delete('events/:eventId/documents/:docId')
  deleteDocument(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('docId') docId: string,
  ) {
    return this.eventsService.deleteDocument(user.sub, eventId, docId);
  }

  @Post('events/:eventId/members')
  addMember(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Body() dto: AddEventMemberDto,
  ) {
    return this.eventsService.addEventMember(user.sub, eventId, dto);
  }

  @Delete('events/:eventId/members/:memberId')
  removeMember(
    @CurrentUser() user: AuthUserPayload,
    @Param('eventId') eventId: string,
    @Param('memberId') memberId: string,
  ) {
    return this.eventsService.removeEventMember(user.sub, eventId, memberId);
  }
}
