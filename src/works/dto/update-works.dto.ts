import { Type } from 'class-transformer';
import { IsArray, IsOptional, IsString, ValidateNested } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { WorkGroupItemDto } from './work-group-item.dto';

export class UpdateWorksDto {
  @ApiPropertyOptional({ description: 'Works name', example: 'Project Manhattan Renovation' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Works description', example: 'Complete renovation works for Manhattan project' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Array of work groups with their associated tasks',
    type: [WorkGroupItemDto]
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkGroupItemDto)
  workGroups?: WorkGroupItemDto[];
}
