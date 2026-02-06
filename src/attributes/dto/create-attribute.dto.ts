import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttributeType } from '../attributes.schema';

export class CreateAttributeDto {
  @ApiProperty({ description: 'Attribute name', example: 'Color' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Attribute description', example: 'Color selection for product variants' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ 
    description: 'Attribute type (determines validation and UI representation)',
    enum: AttributeType,
    example: 'STRING'
  })
  @IsNotEmpty()
  @IsEnum(AttributeType, { message: 'Type must be a valid attribute type' })
  type: AttributeType;
}
