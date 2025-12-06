import { IsDecimal, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class BoundingBoxDTO {
  @IsDecimal()
  @IsOptional()
  minLat: number | null = null;

  @IsDecimal()
  @IsOptional()
  minLng: number | null = null;

  @IsDecimal()
  @IsOptional()
  maxLat: number | null = null;

  @IsDecimal()
  @IsOptional()
  maxLng: number | null = null;

  @IsString()
  @IsOptional()
  region: string | null = null;
}
