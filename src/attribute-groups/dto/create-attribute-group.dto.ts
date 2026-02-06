import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttributeItemDto } from './attribute-item.dto';

export class CreateAttributeGroupDto {
  @ApiProperty({ description: 'Attribute group name', example: 'Dimensions' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Attribute group description', example: 'Physical dimensions of the product' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ 
    description: 'List of attributes in this group with their display order',
    type: [AttributeItemDto]
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttributeItemDto)
  attributes: AttributeItemDto[];
}
