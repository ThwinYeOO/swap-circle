import {
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { ApiSuccess, PublicUser } from '@swapcircle/shared';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getProfile(
    @Req() request: AuthenticatedRequest,
  ): Promise<ApiSuccess<PublicUser>> {
    return { data: await this.usersService.getProfile(this.getUserId(request)) };
  }

  @Patch('me')
  async updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ): Promise<ApiSuccess<PublicUser>> {
    return {
      data: await this.usersService.updateProfile(this.getUserId(request), dto),
    };
  }

  private getUserId(request: AuthenticatedRequest): string {
    if (!request.user) {
      throw new UnauthorizedException('A valid access token is required.');
    }
    return request.user.sub;
  }
}
