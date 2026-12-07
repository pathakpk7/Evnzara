import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccessControlService } from '../common/access-control.service';
import { CreateIncidentDto, ScanCheckInDto, UpdateIncidentDto } from './dto/command.dto';

@Injectable()
export class CommandService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessControlService,
  ) {}

  async getCheckInStats(userId: string, eventId: string) {
    const { event } = await this.access.assertEventAccess(userId, eventId);
    const [passes, incidents] = await Promise.all([
      this.prisma.eventPass.findMany({
        where: { eventId },
        orderBy: [{ checkedInAt: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.incidentLog.findMany({
        where: { eventId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const totalPasses = passes.length;
    const checkedInCount = passes.filter((p) => p.status === 'CHECKED_IN').length;

    return {
      capacity: event.capacity,
      totalPasses,
      checkedInCount,
      remainingPasses: Math.max(0, totalPasses - checkedInCount),
      occupancyPercent: event.capacity > 0 ? Math.round((checkedInCount / event.capacity) * 100) : 0,
      passes,
      incidents,
    };
  }

  async scanPass(userId: string, userName: string, eventId: string, dto: ScanCheckInDto) {
    await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'COORDINATOR',
    ]);

    let code = dto.passCode.trim();
    if (code.startsWith('{')) {
      try {
        const parsed = JSON.parse(code);
        if (parsed.passCode) code = String(parsed.passCode).trim();
      } catch {
        // treat raw input as passCode
      }
    }

    const pass = await this.prisma.eventPass.findFirst({
      where: { eventId, passCode: code },
    });
    if (!pass) {
      throw new NotFoundException(`No valid pass found for code "${code}"`);
    }
    if (pass.status === 'CANCELLED') {
      throw new BadRequestException('This pass has been cancelled');
    }
    if (pass.status === 'CHECKED_IN') {
      return {
        alreadyCheckedIn: true,
        message: `${pass.holderName} was already checked in at ${pass.checkedInAt?.toISOString()}`,
        pass,
      };
    }

    const updated = await this.prisma.eventPass.update({
      where: { id: pass.id },
      data: {
        status: 'CHECKED_IN',
        checkedInAt: new Date(),
        checkedInBy: userName,
        checkedInChapter: dto.chapterTitle || 'Main Gate',
      },
    });

    return {
      alreadyCheckedIn: false,
      message: `${updated.holderName} checked in successfully (${updated.tierName})`,
      pass: updated,
    };
  }

  async createIncident(userId: string, reporterName: string, eventId: string, dto: CreateIncidentDto) {
    await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'COORDINATOR',
    ]);
    return this.prisma.incidentLog.create({
      data: {
        eventId,
        title: dto.title.trim(),
        description: dto.description.trim(),
        severity: dto.severity || 'MEDIUM',
        status: 'OPEN',
        reportedBy: reporterName,
        assignedTo: dto.assignedTo?.trim(),
      },
    });
  }

  async updateIncident(
    userId: string,
    eventId: string,
    incidentId: string,
    dto: UpdateIncidentDto,
  ) {
    await this.access.assertEventAccess(userId, eventId, [
      'OWNER',
      'ADMIN',
      'PLANNER',
      'COORDINATOR',
    ]);
    const existing = await this.prisma.incidentLog.findFirst({
      where: { id: incidentId, eventId },
    });
    if (!existing) throw new NotFoundException('Incident not found');

    return this.prisma.incidentLog.update({
      where: { id: incidentId },
      data: {
        ...dto,
        resolvedAt: dto.status === 'RESOLVED' ? new Date() : existing.resolvedAt,
      },
    });
  }
}
