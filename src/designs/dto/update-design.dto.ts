import { Type } from 'class-transformer';
import { IsArray, IsOptional, IsString, IsUrl, ValidateNested, IsNumber, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBase64SizeValid } from '../../common/validators/base64-size.validator';
import { DesignCombinationDto } from './design-combination.dto';

export class UpdateDesignDto {
  @ApiPropertyOptional({ description: 'Design name', example: 'Modern Living Room' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Design description', example: 'Contemporary living room with minimalist aesthetic' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'URL to the Coohom design', example: 'https://www.coohom.com/pub/design/12345' })
  @IsOptional()
  @IsUrl({}, { message: 'Coohom URL must be a valid URL' })
  coohomUrl?: string;

  @ApiPropertyOptional({ 
    description: 'Base64 encoded thumbnail image (max 60KB)',
    format: 'base64'
  })
  @IsOptional()
  @IsString()
  @IsBase64SizeValid(60, { message: 'Thumbnail image must be less than 60KB' })
  thumbnail?: string;

  @ApiPropertyOptional({ 
    description: 'Design combinations of residence types, room types, and themes',
    type: [DesignCombinationDto]
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DesignCombinationDto)
  combinations?: DesignCombinationDto[];

  @ApiPropertyOptional({ description: 'Budget category ID', example: '507f1f77bcf86cd799439011' })
  @IsOptional()
  @IsString()
  budgetCategory?: string;

  @ApiPropertyOptional({ description: 'Design price', example: 25000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  price?: number;
}
