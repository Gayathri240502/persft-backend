import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBase64SizeValid } from '../../common/validators/base64-size.validator';

export class CreateThemeDto {
  @ApiProperty({ description: 'Theme name', example: 'Modern Minimalist' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Theme description', example: 'Clean lines and minimal ornamentation with neutral color palette' })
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
    description: 'Array of room type IDs (MongoDB ObjectIds) that this theme is compatible with',
    type: [String],
    example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012']
  })
  @IsNotEmpty()
  @IsArray()
  roomTypes: string[];
}
