import { Type } from 'class-transformer';
import {
  IsArray,
  IsBase64,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttributeValueDto } from './attribute-value.dto';

export class CreateProductDto {
  @ApiProperty({ description: 'Product name', example: 'Modern Office Chair' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({ description: 'Unique product SKU', example: 'CHAIR-001' })
  @IsNotEmpty()
  @IsString()
  sku: string;

  @ApiProperty({ description: 'Product price', example: 299.99, minimum: 0 })
  @IsNotEmpty()
  @IsNumber()
  @IsPositive({ message: 'Price must be a positive number' })
  price: number;

  @ApiPropertyOptional({ description: 'Product brand', example: 'Ergonomica' })
  @IsOptional()
  @IsString()
  brand?: string;

  @ApiPropertyOptional({ description: 'Product model name', example: 'EG-500-Plus' })
  @IsOptional()
  @IsString()
  modelName?: string;

  @ApiPropertyOptional({ description: 'Coohom ID reference', example: 'CH123456' })
  @IsOptional()
  @IsString()
  coohomId?: string;

  @ApiPropertyOptional({ description: 'Product description', example: 'Ergonomic office chair with adjustable height and lumbar support' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Base64 encoded thumbnail image (max 64KB)' })
  @IsOptional()
  @IsBase64()
  @MaxLength(87500, { message: 'Thumbnail size cannot exceed 64KB' })
  thumbnail?: string;

  @ApiProperty({ description: 'Category ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439011' })
  @IsNotEmpty()
  @IsMongoId({ message: 'Category ID must be a valid MongoDB ObjectId' })
  category: string;

  @ApiProperty({ description: 'Sub-category ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439012' })
  @IsNotEmpty()
  @IsMongoId({ message: 'Sub-category ID must be a valid MongoDB ObjectId' })
  subCategory: string;

  @ApiProperty({ description: 'Work group ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439013' })
  @IsNotEmpty()
  @IsMongoId({ message: 'Work group ID must be a valid MongoDB ObjectId' })
  workGroup: string;

  @ApiProperty({ description: 'Work task ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439014' })
  @IsNotEmpty()
  @IsMongoId({ message: 'Work task ID must be a valid MongoDB ObjectId' })
  workTask: string;

  @ApiProperty({ description: 'Product attribute values', type: [AttributeValueDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttributeValueDto)
  attributeValues: AttributeValueDto[];
}
