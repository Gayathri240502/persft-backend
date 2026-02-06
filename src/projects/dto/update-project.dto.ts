import { Type } from 'class-transformer';
import { IsArray, IsBase64, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ProjectSelectionDto } from './project-selection.dto';

export class UpdateProjectDto {
  @ApiPropertyOptional({ description: 'Project name', example: 'Modern Family Home 2025' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Project description', example: 'A modern family home with 4 bedrooms' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ 
    description: 'Base64 encoded thumbnail image (max 64KB)',
    format: 'base64'
  })
  @IsOptional()
  @IsBase64()
  @MaxLength(87500, { message: 'Thumbnail size cannot exceed 64KB' })
  thumbnail?: string;

  @ApiPropertyOptional({ 
    description: 'Project selections (combinations of residence types, room types, themes, and designs)',
    type: [ProjectSelectionDto]
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProjectSelectionDto)
  selections?: ProjectSelectionDto[];
}
