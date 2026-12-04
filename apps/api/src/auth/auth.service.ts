import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import { parsePhoneNumber } from 'libphonenumber-js';
import type {
  AuthSession,
  PublicUser,
  VerificationStarted,
} from '@swapcircle/shared';
import { PrismaService } from '../database/prisma.service';
import { toPublicUser } from '../users/user.mapper';
import { TwilioVerificationService } from './twilio-verification.service';

type IssuedSession = AuthSession & {
  refreshToken: string;
};

const refreshLifetimeMs = 30 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly verification: TwilioVerificationService,
    private readonly jwtService: JwtService,
  ) {}

  async startVerification(input: string): Promise<VerificationStarted> {
    const phoneNumber = this.normalizeMyanmarNumber(input);
    await this.verification.start(phoneNumber);
    return { phoneNumber, status: 'pending' };
  }

  async verifyCode(input: string, code: string): Promise<IssuedSession> {
    const phoneNumber = this.normalizeMyanmarNumber(input);
    const approved = await this.verification.check(phoneNumber, code);
    if (!approved) {
      throw new UnauthorizedException('The verification code is incorrect or expired.');
    }

    const verifiedAt = new Date();
    const user = await this.prisma.user.upsert({
      where: { phoneNumber },
      create: { phoneNumber, phoneVerifiedAt: verifiedAt },
      update: { phoneVerifiedAt: verifiedAt },
    });

    return this.issueSession(toPublicUser(user));
  }

  async refresh(refreshToken: string | undefined): Promise<IssuedSession> {
    if (!refreshToken) {
      throw new UnauthorizedException('A refresh session is required.');
    }

    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash: this.hashToken(refreshToken) },
      include: { user: true },
    });

    if (!session) {
      throw new UnauthorizedException('The refresh session is invalid or expired.');
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      await this.prisma.refreshSession.delete({ where: { id: session.id } });
      throw new UnauthorizedException('The refresh session is invalid or expired.');
    }

    const nextRefreshToken = this.createRefreshToken();
    const rotation = await this.prisma.refreshSession.updateMany({
      where: {
        id: session.id,
        tokenHash: session.tokenHash,
        expiresAt: { gt: new Date() },
      },
      data: {
        tokenHash: this.hashToken(nextRefreshToken),
        expiresAt: this.getRefreshExpiry(),
      },
    });
    if (rotation.count !== 1) {
      throw new UnauthorizedException('The refresh session is invalid or expired.');
    }

    return {
      accessToken: await this.jwtService.signAsync({}, { subject: session.userId }),
      refreshToken: nextRefreshToken,
      user: toPublicUser(session.user),
    };
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (refreshToken) {
      await this.prisma.refreshSession.deleteMany({
        where: { tokenHash: this.hashToken(refreshToken) },
      });
    }
  }

  private async issueSession(user: PublicUser): Promise<IssuedSession> {
    const refreshToken = this.createRefreshToken();
    await this.prisma.refreshSession.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt: this.getRefreshExpiry(),
      },
    });

    return {
      accessToken: await this.jwtService.signAsync({}, { subject: user.id }),
      refreshToken,
      user,
    };
  }

  private normalizeMyanmarNumber(input: string): string {
    const parsed = parsePhoneNumber(input, 'MM');
    if (!parsed || parsed.country !== 'MM' || !parsed.isValid()) {
      throw new BadRequestException('Enter a valid Myanmar phone number.');
    }
    return parsed.number;
  }

  private createRefreshToken(): string {
    return randomBytes(32).toString('base64url');
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private getRefreshExpiry(): Date {
    return new Date(Date.now() + refreshLifetimeMs);
  }
}
