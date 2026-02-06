import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBase64SizeValid } from '../../common/validators/base64-size.validator';

export class CreateRoomTypeDto {
  @ApiProperty({ description: 'Room type name', example: 'Living Room' })
  @IsNotEmpty()
  @IsString()
  name: string;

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

  @ApiProperty({ 
    description: 'Array of residence type IDs (MongoDB ObjectIds) that this room type belongs to',
    type: [String],
    example: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012']
  })
  @IsNotEmpty()
  @IsArray()
  residenceTypes: string[];
}
