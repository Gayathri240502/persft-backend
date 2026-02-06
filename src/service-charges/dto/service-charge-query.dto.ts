import { IsOptional, IsString, IsEnum, IsBoolean, IsNumber, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ServiceChargeType, CalculationMethod } from '../schemas/service-charge-config.schema';

/**
 * DTO for querying service charges with filters and pagination
 */
export class ServiceChargeQueryDto {
  @ApiPropertyOptional({
    description: 'Page number (1-based)',
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Transform(({ value }) => parseInt(value, 10))
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of items per page',
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Transform(({ value }) => parseInt(value, 10))
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Filter by charge type',
    enum: ServiceChargeType,
  })
  @IsOptional()
  @IsEnum(ServiceChargeType)
  type?: ServiceChargeType;

  @ApiPropertyOptional({
    description: 'Filter by calculation method',
    enum: CalculationMethod,
  })
  @IsOptional()
  @IsEnum(CalculationMethod)
  calculationMethod?: CalculationMethod;

  @ApiPropertyOptional({
    description: 'Filter by active status',
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Search term for name, code, or description',
  })
  @IsOptional()
  @IsString()
  searchTerm?: string;

  @ApiPropertyOptional({
    description: 'Field to sort by',
    default: 'displayOrder',
    enum: ['displayOrder', 'name', 'code', 'type', 'createdAt', 'updatedAt'],
  })
  @IsOptional()
  @IsString()
  sortField?: string = 'displayOrder';

  @ApiPropertyOptional({
    description: 'Sort order',
    default: 'asc',
    enum: ['asc', 'desc'],
  })
  @IsOptional()
  @IsEnum(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'asc';

  @ApiPropertyOptional({
    description: 'Include archived items',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  includeArchived?: boolean = false;
}
