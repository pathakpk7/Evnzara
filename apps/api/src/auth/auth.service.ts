import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'agency'
  );
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const orgName = dto.organizationName?.trim() || `${dto.name.trim()}'s Agency`;
    const baseSlug = slugify(orgName);
    const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

    const user = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: dto.name.trim(),
          email,
          passwordHash,
        },
      });

      const org = await tx.organization.create({
        data: {
          name: orgName,
          slug: uniqueSlug,
          country: dto.country || 'India',
          currency: dto.currency || 'INR',
          plan: 'AGENCY_PRO',
        },
      });

      await tx.membership.create({
        data: {
          userId: createdUser.id,
          organizationId: org.id,
          role: 'OWNER',
        },
      });

      await tx.subscription.create({
        data: {
          organizationId: org.id,
          plan: 'AGENCY_PRO',
          status: 'ACTIVE',
          billingCycle: 'ANNUAL',
          amountInr: 49999,
          currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        },
      });

      return createdUser;
    });

    const token = await this.signToken(user.id, user.email, user.name);
    const profile = await this.getProfile(user.id);
    return { token, ...profile };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const token = await this.signToken(user.id, user.email, user.name);
    const profile = await this.getProfile(user.id);
    return { token, ...profile };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        createdAt: true,
        memberships: {
          include: {
            organization: {
              include: { subscription: true },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!user) {
      throw new UnauthorizedException('User account no longer exists');
    }
    return { user };
  }

  private async signToken(sub: string, email: string, name: string): Promise<string> {
    return this.jwtService.signAsync({ sub, email, name });
  }
}
