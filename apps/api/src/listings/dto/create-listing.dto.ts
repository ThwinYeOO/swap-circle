import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  listingCategories,
  type CreateListingInput,
  type ListingCategory,
} from '@swapcircle/shared';

function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class CreateListingDto implements CreateListingInput {
  @Transform(({ value }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title!: string;

  @Transform(({ value }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description!: string;

  @IsIn(listingCategories)
  category!: ListingCategory;

  @Transform(({ value }) => trimString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  township!: string;

  @IsInt()
  @Min(1)
  @Max(2_000_000_000)
  pricePerDay!: number;
}
