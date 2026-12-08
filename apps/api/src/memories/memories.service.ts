import { Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { AccessControlService } from '../common/access-control.service';
import { CreateMediaUrlDto, UpdateMediaModerationDto } from './dto/memories.dto';

@Injectable()
export class MemoriesService {
  private readonly logger = new Logger(MemoriesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessControlService,
  ) {}

  private hasCloudinaryConfig(): boolean {
    return Boolean(
      process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
        process.env.CLOUDINARY_API_KEY?.trim() &&
        process.env.CLOUDINARY_API_SECRET?.trim(),
    );
  }

  private configureCloudinary() {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim(),
      api_key: process.env.CLOUDINARY_API_KEY?.trim(),
      api_secret: process.env.CLOUDINARY_API_SECRET?.trim(),
      secure: true,
    });
  }

  private getUploadsDir(): string {
    return process.env.VERCEL
      ? path.join('/tmp', 'evnzara-uploads')
      : path.join(process.cwd(), 'uploads');
  }

  private async storeUploadedFile(eventId: string, file: Express.Multer.File): Promise<string> {
    if (this.hasCloudinaryConfig()) {
      this.configureCloudinary();
      return new Promise<string>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `evnzara/events/${eventId}`,
            resource_type: 'auto',
            public_id: `evz-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
          },
          (err, result) => {
            if (err || !result?.secure_url) {
              return reject(
                new InternalServerErrorException(err?.message || 'Cloudinary upload failed'),
              );
            }
            return resolve(result.secure_url);
          },
        );
        stream.end(file.buffer);
      });
    }

    const uploadsDir = this.getUploadsDir();
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const ext = path.extname(file.originalname) || '.png';
    const filename = `evz-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    fs.writeFileSync(path.join(uploadsDir, filename), file.buffer);
    return `/uploads/${filename}`;
  }

  private extractCloudinaryPublicId(fileUrl: string): string | null {
    const marker = '/upload/';
    const idx = fileUrl.indexOf(marker);
    if (idx === -1) return null;
    const afterUpload = fileUrl.slice(idx + marker.length);
    const withoutVersion = afterUpload.replace(/^v\d+\//, '');
    const dotIdx = withoutVersion.lastIndexOf('.');
    return dotIdx > 0 ? withoutVersion.slice(0, dotIdx) : withoutVersion;
  }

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
    const fileUrl = await this.storeUploadedFile(eventId, file);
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

    if (this.hasCloudinaryConfig() && existing.fileUrl.includes('res.cloudinary.com')) {
      const publicId = this.extractCloudinaryPublicId(existing.fileUrl);
      if (publicId) {
        try {
          this.configureCloudinary();
          const resourceType = existing.mimeType?.startsWith('video/') ? 'video' : 'image';
          await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
        } catch (err) {
          this.logger.warn(
            `Cloudinary delete skipped for ${publicId}: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }
    } else if (existing.fileUrl.startsWith('/uploads/')) {
      const localPath = path.join(this.getUploadsDir(), path.basename(existing.fileUrl));
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
      }
    }

    await this.prisma.mediaAsset.delete({ where: { id: mediaId } });
    return { deleted: true };
  }
}
