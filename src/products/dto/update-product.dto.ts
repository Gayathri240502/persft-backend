import { Type } from 'class-transformer';
import {
  IsArray,
  IsBase64,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AttributeValueDto } from './attribute-value.dto';

export class UpdateProductDto {
  @ApiPropertyOptional({ description: 'Product name', example: 'Modern Office Chair' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Unique product SKU', example: 'CHAIR-001' })
  @IsOptional()
  @IsString()
  sku?: string;

  @ApiPropertyOptional({ description: 'Product price', example: 299.99, minimum: 0 })
  @IsOptional()
  @IsNumber()
  @IsPositive({ message: 'Price must be a positive number' })
  price?: number;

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

  @ApiPropertyOptional({ description: 'Category ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439011' })
  @IsOptional()
  @IsMongoId({ message: 'Category ID must be a valid MongoDB ObjectId' })
  category?: string;

  @ApiPropertyOptional({ description: 'Sub-category ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439012' })
  @IsOptional()
  @IsMongoId({ message: 'SubCategory ID must be a valid MongoDB ObjectId' })
  subCategory?: string;

  @ApiPropertyOptional({ description: 'Work group ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439013' })
  @IsOptional()
  @IsMongoId({ message: 'WorkGroup ID must be a valid MongoDB ObjectId' })
  workGroup?: string;

  @ApiPropertyOptional({ description: 'Work task ID (MongoDB ObjectId)', example: '507f1f77bcf86cd799439014' })
  @IsOptional()
  @IsMongoId({ message: 'WorkTask ID must be a valid MongoDB ObjectId' })
  workTask?: string;

  @ApiPropertyOptional({ description: 'Product attribute values', type: [AttributeValueDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttributeValueDto)
  attributeValues?: AttributeValueDto[];
}
