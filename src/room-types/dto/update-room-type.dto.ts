import { IsArray, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBase64SizeValid } from '../../common/validators/base64-size.validator';

export class UpdateRoomTypeDto {
  @ApiPropertyOptional({ description: 'Room type name', example: 'Living Room' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Room type description', example: 'Main living space for relaxation and entertainment' })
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

  @ApiPropertyOptional({ 
    description: 'Array of residence type IDs (MongoDB ObjectIds) that this room type belongs to',
    type: [String],
    example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012']
  })
  @IsOptional()
  @IsArray()
  residenceTypes?: string[];
}
