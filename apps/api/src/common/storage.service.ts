import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);

  hasCloudinaryConfig(): boolean {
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

  getUploadsDir(): string {
    return process.env.VERCEL
      ? path.join('/tmp', 'evnzara-uploads')
      : path.join(process.cwd(), 'uploads');
  }

  /**
   * Uploads an image, video, or PDF buffer to Cloudinary (with local disk fallback).
   */
  async uploadBuffer(
    folder: string,
    file: Express.Multer.File,
    resourceType: 'auto' | 'image' | 'raw' = 'auto',
  ): Promise<string> {
    if (this.hasCloudinaryConfig()) {
      this.configureCloudinary();
      return new Promise<string>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: resourceType,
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

  async deleteByUrl(fileUrl: string, mimeType?: string | null) {
    if (this.hasCloudinaryConfig() && fileUrl.includes('res.cloudinary.com')) {
      const publicId = this.extractCloudinaryPublicId(fileUrl);
      if (!publicId) return;
      try {
        this.configureCloudinary();
        const resourceType = mimeType?.startsWith('video/')
          ? 'video'
          : mimeType === 'application/pdf'
          ? 'raw'
          : 'image';
        await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
      } catch (err) {
        this.logger.warn(
          `Cloudinary delete skipped for ${publicId}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
      return;
    }

    if (fileUrl.startsWith('/uploads/')) {
      const localPath = path.join(this.getUploadsDir(), path.basename(fileUrl));
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
      }
    }
  }
}
