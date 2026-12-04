import {
  Body,
  Controller,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { ApiSuccess, AuthSession, VerificationStarted } from '@swapcircle/shared';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { StartOtpDto } from './dto/start-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';

const refreshCookie = 'swapcircle_refresh';
const cookieLifetimeMs = 30 * 24 * 60 * 60 * 1000;
const cookiePath = '/api/v1/auth';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('otp/start')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  async startOtp(
    @Body() dto: StartOtpDto,
  ): Promise<ApiSuccess<VerificationStarted>> {
    return { data: await this.authService.startVerification(dto.phoneNumber) };
  }

  @Post('otp/verify')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async verifyOtp(
    @Body() dto: VerifyOtpDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiSuccess<AuthSession>> {
    const issued = await this.authService.verifyCode(dto.phoneNumber, dto.code);
    this.setRefreshCookie(response, issued.refreshToken);
    return {
      data: {
        accessToken: issued.accessToken,
        user: issued.user,
      },
    };
  }

  @Post('refresh')
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiSuccess<AuthSession>> {
    const issued = await this.authService.refresh(request.cookies?.[refreshCookie]);
    this.setRefreshCookie(response, issued.refreshToken);
    return {
      data: {
        accessToken: issued.accessToken,
        user: issued.user,
      },
    };
  }

  @Post('logout')
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiSuccess<{ loggedOut: true }>> {
    await this.authService.logout(request.cookies?.[refreshCookie]);
    response.clearCookie(refreshCookie, this.cookieOptions());
    return { data: { loggedOut: true } };
  }

  private setRefreshCookie(response: Response, token: string): void {
    response.cookie(refreshCookie, token, {
      ...this.cookieOptions(),
      maxAge: cookieLifetimeMs,
    });
  }

  private cookieOptions(): {
    httpOnly: true;
    secure: boolean;
    sameSite: 'lax';
    path: string;
  } {
    return {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: cookiePath,
    };
  }
}
