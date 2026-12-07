import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    organizationId: string;
    userId?: string;
    actorName: string;
    action: string;
    entityType: string;
    entityId?: string;
    details?: string;
  }) {
    return this.prisma.auditLog.create({
      data: {
        organizationId: params.organizationId,
        userId: params.userId || null,
        actorName: params.actorName,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId || null,
        details: params.details || null,
      },
    });
  }

  async notify(params: {
    organizationId: string;
    userId?: string;
    title: string;
    message: string;
    category?: string;
    linkHref?: string;
  }) {
    return this.prisma.notification.create({
      data: {
        organizationId: params.organizationId,
        userId: params.userId || null,
        title: params.title,
        message: params.message,
        category: params.category || 'SYSTEM',
        linkHref: params.linkHref || null,
      },
    });
  }
}
