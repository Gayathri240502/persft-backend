import { Type } from 'class-transformer';
import { IsArray, IsMongoId, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBase64SizeValid } from '../../common/validators/base64-size.validator';

export class CreateSubCategoryDto {
  @ApiProperty({ description: 'Subcategory name', example: 'Coffee Tables' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Subcategory description', example: 'Tables designed for placement in front of seating arrangements' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ 
    description: 'Base64 encoded thumbnail image (max 60KB)',
    format: 'base64'
  })
  @IsOptional()
  @IsString()
  @IsBase64SizeValid(60, { message: 'Thumbnail image must be less than 60KB' })
  thumbnail?: string;

  @ApiProperty({ 
    description: 'Parent category ID (MongoDB ObjectId)',
    example: '507f1f77bcf86cd799439011'
  })
  @IsNotEmpty()
  @IsMongoId({ message: 'Category ID must be a valid MongoDB ObjectId' })
  category: string;

  @ApiPropertyOptional({ 
    description: 'Array of attribute group IDs (MongoDB ObjectIds) associated with this subcategory',
    type: [String],
    example: ['507f1f77bcf86cd799439012', '507f1f77bcf86cd799439013']
  })
  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true, message: 'Each attribute group ID must be a valid MongoDB ObjectId' })
  attributeGroups?: string[];

  @ApiPropertyOptional({ description: 'HSN Code', example: '9403' })
  @IsOptional()
  @IsString()
  hsnCode?: string;
}
