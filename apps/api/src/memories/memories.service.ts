import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccessControlService } from '../common/access-control.service';
import { StorageService } from '../common/storage.service';
import { CreateMediaUrlDto, UpdateMediaModerationDto } from './dto/memories.dto';

@Injectable()
export class MemoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessControlService,
    private readonly storage: StorageService,
  ) {}

  async listEventMedia(userId: string, eventId: string) {
    await this.access.assertEventAccess(userId, eventId);
    return this.prisma.mediaAsset.findMany({
      where: { eventId },
      include: { chapter: { select: { id: true, title: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createFromUpload(
    userId: string,
    userName: string,
    eventId: string,
    file: Express.Multer.File,
    title?: string,
    caption?: string,
    chapterId?: string,
  ) {
    await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'COORDINATOR',
    ]);
    const fileUrl = await this.storage.uploadBuffer(`evnzara/events/${eventId}`, file, 'auto');
    return this.prisma.mediaAsset.create({
      data: {
        eventId,
        chapterId: chapterId || null,
        title: title?.trim() || file.originalname,
        caption: caption?.trim(),
        fileUrl,
        mimeType: file.mimetype,
        fileSize: file.size,
        uploadedBy: userName,
        moderationStatus: 'APPROVED',
      },
      include: { chapter: { select: { id: true, title: true } } },
    });
  }

  async createFromUrl(
    userId: string,
    userName: string,
    eventId: string,
    dto: CreateMediaUrlDto,
  ) {
    await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'COORDINATOR',
    ]);
    return this.prisma.mediaAsset.create({
      data: {
        eventId,
        chapterId: dto.chapterId || null,
        title: dto.title.trim(),
        caption: dto.caption?.trim(),
        fileUrl: dto.fileUrl.trim(),
        mimeType: 'image/jpeg',
        fileSize: 0,
        uploadedBy: userName,
        moderationStatus: 'APPROVED',
      },
      include: { chapter: { select: { id: true, title: true } } },
    });
  }

  async moderateMedia(
    userId: string,
    eventId: string,
    mediaId: string,
    dto: UpdateMediaModerationDto,
  ) {
    await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'COORDINATOR',
    ]);
    const existing = await this.prisma.mediaAsset.findFirst({ where: { id: mediaId, eventId } });
    if (!existing) throw new NotFoundException('Media asset not found');
    return this.prisma.mediaAsset.update({
      where: { id: mediaId },
      data: { moderationStatus: dto.moderationStatus },
    });
  }

  async deleteMedia(userId: string, eventId: string, mediaId: string) {
    await this.access.assertEventAccess(userId, eventId, ['OWNER', 'ADMIN', 'PLANNER']);
    const existing = await this.prisma.mediaAsset.findFirst({ where: { id: mediaId, eventId } });
    if (!existing) throw new NotFoundException('Media asset not found');
    await this.storage.deleteByUrl(existing.fileUrl, existing.mimeType);
    await this.prisma.mediaAsset.delete({ where: { id: mediaId } });
    return { deleted: true };
  }
}
