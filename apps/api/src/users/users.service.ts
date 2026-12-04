import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { UpdateUserProfile } from '@swapcircle/shared';
import { PrismaService } from '../database/prisma.service';
import { toPublicUser } from './user.mapper';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('The user profile was not found.');
    }
    return toPublicUser(user);
  }

  async updateProfile(userId: string, input: UpdateUserProfile) {
    if (input.displayName === undefined && input.township === undefined) {
      throw new BadRequestException('Provide at least one profile field to update.');
    }

    const data: { displayName?: string; township?: string | null } = {};
    if (input.displayName !== undefined) {
      data.displayName = input.displayName.trim();
    }
    if (input.township !== undefined) {
      data.township = input.township?.trim() || null;
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data,
    });
    return toPublicUser(user);
  }
}
