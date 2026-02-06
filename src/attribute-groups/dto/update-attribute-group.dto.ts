import { Type } from 'class-transformer';
import { IsArray, IsOptional, IsString, ValidateNested } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AttributeItemDto } from './attribute-item.dto';

export class UpdateAttributeGroupDto {
  @ApiPropertyOptional({ description: 'Attribute group name', example: 'Dimensions' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Attribute group description', example: 'Physical dimensions of the product' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ 
    description: 'List of attributes in this group with their display order',
    type: [AttributeItemDto]
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttributeItemDto)
  attributes?: AttributeItemDto[];
}
