import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBase64SizeValid } from '../../common/validators/base64-size.validator';

export class CreateBudgetCategoryDto {
  @ApiProperty({ description: 'Budget category name', example: 'Premium' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Budget category description', example: 'High-end designs with premium materials' })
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
}
