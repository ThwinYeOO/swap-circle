import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  CreateListingInput,
  ListingSearchParams,
  ListingSearchResult,
  ListingSort,
  OwnerListing,
  PublicListing,
  UpdateListingInput,
} from '@swapcircle/shared';
import { PrismaService } from '../database/prisma.service';

type ListingWithOwner = Prisma.ListingGetPayload<{
  include: { owner: { select: { displayName: true } } };
}>;

const listingInclude = {
  owner: { select: { displayName: true } },
} satisfies Prisma.ListingInclude;

const sortOrder: Record<ListingSort, Prisma.ListingOrderByWithRelationInput[]> = {
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
  price_asc: [{ pricePerDay: 'asc' }, { createdAt: 'desc' }],
  price_desc: [{ pricePerDay: 'desc' }, { createdAt: 'desc' }],
  title_asc: [{ title: 'asc' }, { createdAt: 'desc' }],
};

function toPublicListing(listing: ListingWithOwner): PublicListing {
  return {
    id: listing.id,
    title: listing.title,
    description: listing.description,
    category: listing.category,
    township: listing.township,
    pricePerDay: listing.pricePerDay,
    currency: listing.currency,
    ownerDisplayName: listing.owner.displayName,
    createdAt: listing.createdAt.toISOString(),
    updatedAt: listing.updatedAt.toISOString(),
  };
}

function toOwnerListing(listing: ListingWithOwner): OwnerListing {
  return {
    ...toPublicListing(listing),
    status: listing.status,
  };
}

@Injectable()
export class ListingsService {
  constructor(private readonly prisma: PrismaService) {}

  async search(input: ListingSearchParams): Promise<ListingSearchResult> {
    const page = input.page ?? 1;
    const pageSize = input.pageSize ?? 12;
    const query = input.query?.trim();
    const where: Prisma.ListingWhereInput = { status: 'ACTIVE' };

    if (query) {
      where.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ];
    }
    if (input.category) {
      where.category = input.category;
    }
    if (input.township) {
      where.township = { equals: input.township.trim(), mode: 'insensitive' };
    }

    const [listings, total] = await this.withDatabase(() =>
      Promise.all([
        this.prisma.listing.findMany({
          where,
          include: listingInclude,
          orderBy: sortOrder[input.sort ?? 'newest'],
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        this.prisma.listing.count({ where }),
      ]),
    );

    return {
      items: listings.map(toPublicListing),
      page,
      pageSize,
      total,
    };
  }

  async create(ownerId: string, input: CreateListingInput): Promise<OwnerListing> {
    return this.withDatabase(async () => {
      const listing = await this.prisma.listing.create({
        data: { ...input, ownerId },
        include: listingInclude,
      });
      return toOwnerListing(listing);
    });
  }

  async getMine(ownerId: string): Promise<OwnerListing[]> {
    return this.withDatabase(async () => {
      const listings = await this.prisma.listing.findMany({
        where: { ownerId },
        include: listingInclude,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });
      return listings.map(toOwnerListing);
    });
  }

  async update(
    ownerId: string,
    listingId: string,
    input: UpdateListingInput,
  ): Promise<OwnerListing> {
    if (!Object.values(input).some((value) => value !== undefined)) {
      throw new BadRequestException('Provide at least one listing field to update.');
    }

    return this.withDatabase(async () => {
      const updated = await this.prisma.listing.updateMany({
        where: { id: listingId, ownerId },
        data: input,
      });
      if (updated.count !== 1) {
        throw new NotFoundException('The listing was not found.');
      }

      const listing = await this.prisma.listing.findUnique({
        where: { id: listingId },
        include: listingInclude,
      });
      if (!listing) {
        throw new NotFoundException('The listing was not found.');
      }
      return toOwnerListing(listing);
    });
  }

  private async withDatabase<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientInitializationError) {
        throw new ServiceUnavailableException(
          'Listing data is unavailable. Ensure PostgreSQL is running and migrations are applied.',
        );
      }
      throw error;
    }
  }
}
