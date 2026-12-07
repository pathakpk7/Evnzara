import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export const ROLE_HIERARCHY: Record<string, number> = {
  VIEWER: 1,
  COORDINATOR: 2,
  FINANCE: 3,
  PLANNER: 4,
  ADMIN: 5,
  OWNER: 6,
};

@Injectable()
export class AccessControlService {
  constructor(private readonly prisma: PrismaService) {}

  async assertOrgMembership(userId: string, organizationId: string, allowedRoles?: string[]) {
    const membership = await this.prisma.membership.findUnique({
      where: {
        userId_organizationId: { userId, organizationId },
      },
      include: { organization: true },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have access to this organization');
    }

    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
      throw new ForbiddenException('Insufficient organization role permissions');
    }

    return membership;
  }

  async assertEventAccess(userId: string, eventId: string, allowedRoles?: string[]) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
    });
    if (!event) {
      throw new NotFoundException('Event not found');
    }
    const membership = await this.assertOrgMembership(userId, event.organizationId, allowedRoles);
    return { event, membership };
  }
}
