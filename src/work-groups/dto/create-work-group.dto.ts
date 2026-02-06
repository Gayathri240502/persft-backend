import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateWorkGroupDto {
  @ApiProperty({ description: 'Work group name', example: 'Flooring Installation' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Work group description', example: 'Group of tasks related to flooring installation and finishing' })
  @IsOptional()
  @IsString()
  description?: string;
}
