import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsEnum,
  IsBoolean,
  IsNumber,
  IsObject,
  ValidateNested,
  Min,
  Max,
  Matches,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ServiceChargeType, CalculationMethod } from '../schemas/service-charge-config.schema';

/**
 * DTO for BHK-based pricing
 */
export class BhkPricingDto {
  @ApiProperty({
    description: 'Price/value for 2BHK flats',
    example: 30000,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  '2bhk': number;

  @ApiProperty({
    description: 'Price/value for 3BHK flats',
    example: 40000,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  '3bhk': number;
}

/**
 * DTO for creating a new service charge configuration
 */
export class CreateServiceChargeDto {
  @ApiProperty({
    description: 'Unique code identifier (uppercase, underscores allowed)',
    example: 'ELECTRICIAN',
    pattern: '^[A-Z][A-Z0-9_]*$',
  })
  @IsNotEmpty()
  @IsString()
  @Matches(/^[A-Z][A-Z0-9_]*$/, {
    message: 'Code must be uppercase letters, numbers, and underscores only, starting with a letter',
  })
  code: string;

  @ApiProperty({
    description: 'Display name for the charge',
    example: 'Electrician Charges',
  })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Type of charge',
    enum: ServiceChargeType,
    example: ServiceChargeType.MANDATORY,
  })
  @IsNotEmpty()
  @IsEnum(ServiceChargeType)
  type: ServiceChargeType;

  @ApiProperty({
    description: 'Calculation method for the charge',
    enum: CalculationMethod,
    example: CalculationMethod.FLAT_RATE,
  })
  @IsNotEmpty()
  @IsEnum(CalculationMethod)
  calculationMethod: CalculationMethod;

  @ApiProperty({
    description: 'Pricing based on BHK type. For flat_rate: actual amounts. For percentage: percentage values.',
    type: BhkPricingDto,
  })
  @IsNotEmpty()
  @IsObject()
  @ValidateNested()
  @Type(() => BhkPricingDto)
  pricing: BhkPricingDto;

  @ApiPropertyOptional({
    description: 'Rate per square foot (required for per_sqft calculation method)',
    example: 7,
    minimum: 0,
  })
  @ValidateIf((o) => o.calculationMethod === CalculationMethod.PER_SQFT)
  @IsNotEmpty({ message: 'perSqftRate is required when calculationMethod is per_sqft' })
  @IsNumber()
  @Min(0)
  perSqftRate?: number;

  @ApiPropertyOptional({
    description: 'Base for percentage calculation (required for percentage calculation method)',
    example: 'proposal_value',
    enum: ['proposal_value'],
  })
  @ValidateIf((o) => o.calculationMethod === CalculationMethod.PERCENTAGE)
  @IsNotEmpty({ message: 'percentageBase is required when calculationMethod is percentage' })
  @IsString()
  percentageBase?: 'proposal_value';

  @ApiProperty({
    description: 'Description of the charge shown to customers',
    example: 'Professional electrician services for complete home wiring',
  })
  @IsNotEmpty()
  @IsString()
  description: string;

  @ApiPropertyOptional({
    description: 'Additional remarks or notes',
    example: 'Includes standard installation, excludes additional cabling',
  })
  @IsOptional()
  @IsString()
  remarks?: string;

  @ApiPropertyOptional({
    description: 'Whether this charge is active',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Display order for sorting (lower numbers appear first)',
    example: 1,
    minimum: 0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  displayOrder?: number;
}
