import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccessControlService } from '../common/access-control.service';
import { AuditService } from '../common/audit.service';
import { StorageService } from '../common/storage.service';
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

function makeEventSlug(title: string): string {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'event';
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessControlService,
    private readonly audit: AuditService,
    private readonly storage: StorageService,
  ) {}

  async listOrgEvents(userId: string, orgId: string) {
    await this.access.assertOrgMembership(userId, orgId);
    return this.prisma.event.findMany({
      where: { organizationId: orgId },
      include: {
        client: { select: { id: true, name: true, companyName: true } },
        _count: {
          select: {
            chapters: true,
            tasks: true,
            guests: true,
            ticketTiers: true,
            passes: true,
            eventVendors: true,
            expenses: true,
          },
        },
      },
      orderBy: { startDate: 'asc' },
    });
  }

  async createEvent(userId: string, actorName: string, orgId: string, dto: CreateEventDto) {
    await this.access.assertOrgMembership(userId, orgId, ['OWNER', 'ADMIN', 'PLANNER']);

    const org = await this.prisma.organization.findUnique({
      where: { id: orgId },
      select: { plan: true, _count: { select: { events: true } } },
    });
    const planEventLimit: Record<string, number> = {
      FREE: 3,
      STARTER: 15,
      PROFESSIONAL: 250,
      AGENCY_PRO: 250,
      ENTERPRISE: 999999,
    };
    const maxEvents = planEventLimit[org?.plan || 'PROFESSIONAL'] ?? 250;
    if ((org?._count.events ?? 0) >= maxEvents) {
      throw new ForbiddenException(
        `Your ${org?.plan || 'current'} plan allows up to ${maxEvents} events. Upgrade in Workspace Settings to create more.`,
      );
    }

    const event = await this.prisma.$transaction(async (tx) => {
      const created = await tx.event.create({
        data: {
          organizationId: orgId,
          createdById: userId,
          clientId: dto.clientId || null,
          title: dto.title.trim(),
          slug: makeEventSlug(dto.title),
          category: dto.category || 'CORPORATE',
          status: dto.status || 'PLANNING',
          description: dto.description?.trim(),
          venue: dto.venue.trim(),
          city: dto.city.trim(),
          country: dto.country || 'India',
          startDate: new Date(dto.startDate),
          endDate: new Date(dto.endDate),
          capacity: dto.capacity ?? 250,
          targetBudget: dto.targetBudget ?? 500000,
          expectedRevenue: dto.expectedRevenue ?? Math.round((dto.targetBudget ?? 500000) * 1.25),
          eventManagerName: dto.eventManagerName?.trim() || actorName,
          currency: dto.currency || 'INR',
          isPublic: dto.isPublic ?? true,
          accessCode: dto.accessCode?.trim() || null,
        },
      });

      await tx.eventChapter.create({
        data: {
          eventId: created.id,
          title: 'Main Program & Doors Open',
          location: created.venue,
          startTime: created.startDate,
          endTime: created.endDate,
          capacity: created.capacity,
          sortOrder: 1,
        },
      });

      await tx.ticketTier.create({
        data: {
          eventId: created.id,
          name: 'General Admission',
          description: 'Standard event access pass with QR entry',
          price: 0,
          currency: created.currency,
          quantityTotal: created.capacity,
          isActive: true,
        },
      });

      return created;
    });

    await this.audit.log({
      organizationId: orgId,
      userId,
      actorName,
      action: 'EVENT_CREATED',
      entityType: 'Event',
      entityId: event.id,
      details: `${event.title} (${event.category})`,
    });

    return event;
  }

  async getEventWorkspace(userId: string, eventId: string) {
    await this.access.assertEventAccess(userId, eventId);
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      include: {
        organization: { select: { id: true, name: true, currency: true, plan: true, logoUrl: true } },
        client: { select: { id: true, name: true, companyName: true, portalToken: true } },
        members: { orderBy: { createdAt: 'asc' } },
        chapters: { orderBy: { sortOrder: 'asc' } },
        announcements: { orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }] },
        tasks: {
          include: { comments: { orderBy: { createdAt: 'asc' } } },
          orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
        },
        runOfShowItems: { orderBy: { createdAt: 'asc' } },
        documents: { orderBy: { createdAt: 'desc' } },
        _count: {
          select: {
            guests: true,
            passes: true,
            ticketOrders: true,
            incidents: true,
            mediaAssets: true,
            eventVendors: true,
          },
        },
      },
    });
    if (!event) throw new NotFoundException('Event not found');
    return event;
  }

  async updateEvent(userId: string, actorName: string, eventId: string, dto: UpdateEventDto) {
    const { event } = await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER']);
    const updated = await this.prisma.event.update({
      where: { id: eventId },
      data: {
        ...dto,
        accessCode: dto.accessCode === '' ? null : dto.accessCode?.trim(),
        clientId: dto.clientId === '' ? null : dto.clientId,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      },
    });

    await this.audit.log({
      organizationId: event.organizationId,
      userId,
      actorName,
      action: 'EVENT_UPDATED',
      entityType: 'Event',
      entityId: eventId,
      details: dto.status ? `Lifecycle -> ${dto.status}` : updated.title,
    });

    return updated;
  }

  async deleteEvent(userId: string, eventId: string) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN']);
    await this.prisma.event.delete({ where: { id: eventId } });
    return { deleted: true };
  }

  async createChapter(userId: string, eventId: string, dto: CreateChapterDto) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER']);
    const count = await this.prisma.eventChapter.count({ where: { eventId } });
    return this.prisma.eventChapter.create({
      data: {
        eventId,
        title: dto.title.trim(),
        description: dto.description?.trim(),
        location: dto.location?.trim(),
        leadName: dto.leadName?.trim(),
        startTime: new Date(dto.startTime),
        endTime: new Date(dto.endTime),
        capacity: dto.capacity,
        sortOrder: count + 1,
      },
    });
  }

  async deleteChapter(userId: string, eventId: string, chapterId: string) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER']);
    const chapter = await this.prisma.eventChapter.findFirst({ where: { id: chapterId, eventId } });
    if (!chapter) throw new NotFoundException('Chapter not found');
    await this.prisma.eventChapter.delete({ where: { id: chapterId } });
    return { deleted: true };
  }

  async listTasks(userId: string, eventId: string) {
    await this.access.assertEventAccess(userId, eventId);
    return this.prisma.task.findMany({
      where: { eventId },
      include: {
        chapter: { select: { id: true, title: true } },
        comments: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createTask(userId: string, actorName: string, eventId: string, dto: CreateTaskDto) {
    const { event } = await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'COORDINATOR',
    ]);
    const task = await this.prisma.task.create({
      data: {
        eventId,
        chapterId: dto.chapterId || null,
        title: dto.title.trim(),
        description: dto.description?.trim(),
        status: dto.status || 'TODO',
        priority: dto.priority || 'MEDIUM',
        category: dto.category || 'OPERATIONS',
        assigneeName: dto.assigneeName?.trim(),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      },
      include: { comments: true },
    });

    if (task.assigneeName) {
      await this.audit.notify({
        organizationId: event.organizationId,
        title: `Task Assigned: ${task.title}`,
        message: `${actorName} assigned "${task.title}" to ${task.assigneeName} (${event.title}).`,
        category: 'TASK',
        linkHref: `/events/${eventId}`,
      });
    }

    return task;
  }

  async updateTask(userId: string, actorName: string, eventId: string, taskId: string, dto: UpdateTaskDto) {
    const { event } = await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'COORDINATOR',
    ]);
    const existing = await this.prisma.task.findFirst({ where: { id: taskId, eventId } });
    if (!existing) throw new NotFoundException('Task not found');
    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        ...dto,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      },
      include: { comments: true },
    });

    if (dto.status === 'BLOCKED') {
      await this.audit.notify({
        organizationId: event.organizationId,
        title: `Task Blocked: ${updated.title}`,
        message: `${actorName} flagged "${updated.title}" as BLOCKED in ${event.title}.`,
        category: 'TASK',
        linkHref: `/events/${eventId}`,
      });
    }

    return updated;
  }

  async addTaskComment(userId: string, actorName: string, eventId: string, taskId: string, dto: CreateTaskCommentDto) {
    await this.access.assertEventAccess(userId, eventId);
    const task = await this.prisma.task.findFirst({ where: { id: taskId, eventId } });
    if (!task) throw new NotFoundException('Task not found');
    return this.prisma.taskComment.create({
      data: {
        taskId,
        authorName: actorName,
        body: dto.body.trim(),
      },
    });
  }

  async deleteTask(userId: string, eventId: string, taskId: string) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER']);
    const existing = await this.prisma.task.findFirst({ where: { id: taskId, eventId } });
    if (!existing) throw new NotFoundException('Task not found');
    await this.prisma.task.delete({ where: { id: taskId } });
    return { deleted: true };
  }

  // Run-of-Show Day Ops Checklist
  async createRunOfShow(userId: string, eventId: string, dto: CreateRunOfShowDto) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER', 'COORDINATOR']);
    return this.prisma.runOfShowItem.create({
      data: {
        eventId,
        activity: dto.activity.trim(),
        responsiblePerson: dto.responsiblePerson.trim(),
        scheduledTime: dto.scheduledTime.trim(),
        escalationContact: dto.escalationContact?.trim(),
        status: 'SCHEDULED',
      },
    });
  }

  async updateRunOfShow(userId: string, eventId: string, itemId: string, dto: UpdateRunOfShowDto) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER', 'COORDINATOR']);
    const item = await this.prisma.runOfShowItem.findFirst({ where: { id: itemId, eventId } });
    if (!item) throw new NotFoundException('Run-of-Show item not found');
    return this.prisma.runOfShowItem.update({
      where: { id: itemId },
      data: {
        status: dto.status,
        actualCompletionTime:
          dto.actualCompletionTime ||
          (dto.status === 'COMPLETED' ? new Date().toLocaleTimeString() : item.actualCompletionTime),
      },
    });
  }

  async deleteRunOfShow(userId: string, eventId: string, itemId: string) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER']);
    await this.prisma.runOfShowItem.deleteMany({ where: { id: itemId, eventId } });
    return { deleted: true };
  }

  // Event Documents
  async addDocument(userId: string, actorName: string, eventId: string, dto: CreateEventDocumentDto) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER', 'FINANCE']);
    return this.prisma.eventDocument.create({
      data: {
        eventId,
        title: dto.title.trim(),
        docType: dto.docType,
        fileUrl: dto.fileUrl.trim(),
        uploadedBy: actorName,
      },
    });
  }

  async deleteDocument(userId: string, eventId: string, docId: string) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER']);
    const existing = await this.prisma.eventDocument.findFirst({ where: { id: docId, eventId } });
    if (existing) {
      await this.storage.deleteByUrl(existing.fileUrl);
      await this.prisma.eventDocument.delete({ where: { id: docId } });
    }
    return { deleted: true };
  }

  async uploadDocument(
    userId: string,
    actorName: string,
    eventId: string,
    file: Express.Multer.File,
    meta: { title?: string; docType?: string },
  ) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER', 'FINANCE']);
    if (!file) throw new BadRequestException('Document file is required');
    const fileUrl = await this.storage.uploadBuffer(
      `evnzara/events/${eventId}/docs`,
      file,
      file.mimetype.startsWith('image/') ? 'image' : 'raw',
    );
    return this.prisma.eventDocument.create({
      data: {
        eventId,
        title: meta.title?.trim() || file.originalname,
        docType: meta.docType?.trim() || 'GENERAL',
        fileUrl,
        uploadedBy: actorName,
      },
    });
  }

  async uploadCoverImage(
    userId: string,
    actorName: string,
    eventId: string,
    file: Express.Multer.File,
  ) {
    const { event } = await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER']);
    if (!file) throw new BadRequestException('Cover image file is required');
    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Cover banner must be an image');
    }
    const coverImageUrl = await this.storage.uploadBuffer(
      `evnzara/events/${eventId}/cover`,
      file,
      'image',
    );
    const updated = await this.prisma.event.update({
      where: { id: eventId },
      data: { coverImageUrl },
    });
    await this.audit.log({
      organizationId: event.organizationId,
      userId,
      actorName,
      action: 'EVENT_COVER_UPDATED',
      entityType: 'Event',
      entityId: eventId,
    });
    return updated;
  }

  async createAnnouncement(
    userId: string,
    actorName: string,
    eventId: string,
    dto: CreateAnnouncementDto,
  ) {
    const { event } = await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'COORDINATOR',
    ]);
    const ann = await this.prisma.eventAnnouncement.create({
      data: {
        eventId,
        authorName: actorName,
        message: dto.message.trim(),
        isPinned: dto.isPinned ?? false,
      },
    });
    await this.audit.log({
      organizationId: event.organizationId,
      userId,
      actorName,
      action: 'ANNOUNCEMENT_POSTED',
      entityType: 'EventAnnouncement',
      entityId: ann.id,
      details: ann.message.slice(0, 80),
    });
    return ann;
  }

  async deleteAnnouncement(userId: string, eventId: string, annId: string) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER']);
    await this.prisma.eventAnnouncement.deleteMany({ where: { id: annId, eventId } });
    return { deleted: true };
  }

  async addEventMember(userId: string, eventId: string, dto: AddEventMemberDto) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER']);
    return this.prisma.eventMember.create({
      data: {
        eventId,
        memberName: dto.memberName.trim(),
        memberEmail: dto.memberEmail?.trim().toLowerCase(),
        role: dto.role,
      },
    });
  }

  async removeEventMember(userId: string, eventId: string, memberId: string) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER']);
    await this.prisma.eventMember.deleteMany({ where: { id: memberId, eventId } });
    return { deleted: true };
  }
}
