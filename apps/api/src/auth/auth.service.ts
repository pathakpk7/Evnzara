import {
  BadRequestException,
  Injectable,
  ConflictException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto';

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
  private readonly logger = new Logger(AuthService.name);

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

  async requestPasswordReset(dto: ForgotPasswordDto, requestOrigin?: string) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    const genericReply = {
      sent: true,
      message: 'If an account matches this email, a password reset link has been sent.',
    };
    if (!user) return genericReply;

    const resetToken = await this.jwtService.signAsync(
      {
        typ: 'pwd_reset',
        sub: user.id,
        fp: user.passwordHash.slice(-10),
      },
      { expiresIn: '30m' },
    );

    const appBase = (
      requestOrigin ||
      process.env.NEXT_PUBLIC_APP_URL ||
      process.env.CORS_ORIGIN?.split(',')[0] ||
      'https://evnzara.vercel.app'
    )
      .trim()
      .replace(/\/$/, '');
    const resetUrl = `${appBase}/auth?resetToken=${encodeURIComponent(resetToken)}`;

    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (resendKey) {
      const from = process.env.EMAIL_FROM?.trim() || 'EVNZARA <onboarding@resend.dev>';
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${resendKey}`,
          },
          body: JSON.stringify({
            from,
            to: [user.email],
            subject: 'EVNZARA — Reset Your Password',
            text: `Hi ${user.name},\n\nClick the link below to reset your EVNZARA password (valid for 30 minutes):\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
          }),
        });
        if (!res.ok) {
          this.logger.warn(`Password reset email failed (${res.status}): ${await res.text()}`);
        }
      } catch (err) {
        this.logger.warn(
          `Password reset email error: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    } else {
      this.logger.log(`Password reset requested for ${user.email} (RESEND_API_KEY not configured)`);
    }

    return genericReply;
  }

  async resetPassword(dto: ResetPasswordDto) {
    let payload: { typ?: string; sub?: string; fp?: string };
    try {
      payload = await this.jwtService.verifyAsync(dto.token.trim());
    } catch {
      throw new BadRequestException('Reset link is invalid or has expired');
    }

    if (payload.typ !== 'pwd_reset' || !payload.sub || !payload.fp) {
      throw new BadRequestException('Invalid password reset token');
    }

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.passwordHash.slice(-10) !== payload.fp) {
      throw new BadRequestException('This reset link has already been used or is invalid');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });
    return { reset: true, message: 'Password updated. You can now sign in.' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User account no longer exists');
    }
    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) {
      throw new BadRequestException('Current password is incorrect');
    }
    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });
    return { updated: true, message: 'Password changed successfully.' };
  }

  private async signToken(sub: string, email: string, name: string): Promise<string> {
    return this.jwtService.signAsync({ sub, email, name });
  }
}
