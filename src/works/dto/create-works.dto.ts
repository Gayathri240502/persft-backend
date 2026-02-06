import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WorkGroupItemDto } from './work-group-item.dto';

export class CreateWorksDto {
  @ApiProperty({ description: 'Works name', example: 'Project Manhattan Renovation' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Works description', example: 'Complete renovation works for Manhattan project' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Array of work groups with their associated tasks',
    type: [WorkGroupItemDto]
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkGroupItemDto)
  workGroups: WorkGroupItemDto[];
}
