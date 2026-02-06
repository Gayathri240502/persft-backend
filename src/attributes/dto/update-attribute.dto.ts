import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { AttributeType } from '../attributes.schema';

export class UpdateAttributeDto {
  @ApiPropertyOptional({ description: 'Attribute name', example: 'Color' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Attribute description', example: 'Color selection for product variants' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ 
    description: 'Attribute type (determines validation and UI representation)',
    enum: AttributeType,
    example: 'STRING'
  })
  @IsOptional()
  @IsEnum(AttributeType, { message: 'Type must be a valid attribute type' })
  type?: AttributeType;
}
