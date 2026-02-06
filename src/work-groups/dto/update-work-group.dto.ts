import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateWorkGroupDto {
  @ApiPropertyOptional({ description: 'Work group name', example: 'Flooring Installation' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Work group description', example: 'Group of tasks related to flooring installation and finishing' })
  @IsOptional()
  @IsString()
  description?: string;
}
