import type { User } from '@prisma/client';
import type { PublicUser } from '@swapcircle/shared';

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    phoneNumber: user.phoneNumber,
    phoneVerifiedAt: user.phoneVerifiedAt?.toISOString() ?? null,
    displayName: user.displayName,
    township: user.township,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
