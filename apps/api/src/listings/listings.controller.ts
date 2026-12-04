import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type {
  ApiSuccess,
  ListingSearchResult,
  OwnerListing,
} from '@swapcircle/shared';
import type { AuthenticatedRequest } from '../auth/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateListingDto } from './dto/create-listing.dto';
import { SearchListingsDto } from './dto/search-listings.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { ListingsService } from './listings.service';

@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Get()
  async search(
    @Query() query: SearchListingsDto,
  ): Promise<ApiSuccess<ListingSearchResult>> {
    return { data: await this.listingsService.search(query) };
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  async getMine(
    @Req() request: AuthenticatedRequest,
  ): Promise<ApiSuccess<OwnerListing[]>> {
    return { data: await this.listingsService.getMine(this.getUserId(request)) };
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateListingDto,
  ): Promise<ApiSuccess<OwnerListing>> {
    return {
      data: await this.listingsService.create(this.getUserId(request), dto),
    };
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) listingId: string,
    @Body() dto: UpdateListingDto,
  ): Promise<ApiSuccess<OwnerListing>> {
    return {
      data: await this.listingsService.update(
        this.getUserId(request),
        listingId,
        dto,
      ),
    };
  }

  private getUserId(request: AuthenticatedRequest): string {
    if (!request.user) {
      throw new UnauthorizedException('A valid access token is required.');
    }
    return request.user.sub;
  }
}
