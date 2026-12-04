import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import {
  listingCategories,
  listingSortOptions,
  type ListingCategory,
  type ListingSort,
} from '@swapcircle/shared';

export class SearchListingsDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  query?: string;

  @IsOptional()
  @IsIn(listingCategories)
  category?: ListingCategory;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  township?: string;

  @IsOptional()
  @IsIn(listingSortOptions)
  sort?: ListingSort;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1_000)
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize = 12;
}
