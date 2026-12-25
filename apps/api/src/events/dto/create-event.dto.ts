import {
  EVENT_CATEGORY_VALUES,
  ORGANIZER_TYPE_VALUES,
} from "@bettercabanatuan/shared";
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from "class-validator";
import { Transform } from "class-transformer";

export class CreateEventDto {
  @IsString()
  @MinLength(3)
  @MaxLength(140)
  title!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(3000)
  description!: string;

  @IsString()
  @IsIn(EVENT_CATEGORY_VALUES)
  category!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  organizerName!: string;

  @IsOptional()
  @IsString()
  @IsIn(ORGANIZER_TYPE_VALUES)
  organizerType?: string;

  @IsString()
  @MinLength(3)
  @MaxLength(180)
  venue!: string;

  @IsDateString()
  startAt!: string;

  @IsOptional()
  @IsDateString()
  endAt?: string;

  @IsOptional()
  @IsBoolean()
  isFree?: boolean;

  @IsOptional()
  @IsBoolean()
  isCityWide?: boolean;

  @IsOptional()
  @IsString()
  barangaySlug?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" && value.trim() === "" ? undefined : value
  )
  @IsUrl({ protocols: ["http", "https"], require_protocol: true })
  @MaxLength(2048)
  posterUrl?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" && value.trim() === "" ? undefined : value
  )
  @IsUrl({ protocols: ["http", "https"], require_protocol: true })
  @MaxLength(2048)
  sourceUrl?: string;

  @IsOptional()
  @IsString()
  mapsQuery?: string;

  @IsOptional()
  @IsString()
  turnstileToken?: string;
}
