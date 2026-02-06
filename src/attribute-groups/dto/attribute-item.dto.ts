import { IsMongoId, IsNotEmpty, IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AttributeItemDto {
  @ApiProperty({ 
    description: 'Attribute ID (MongoDB ObjectId)', 
    example: '507f1f77bcf86cd799439011' 
  })
  @IsNotEmpty()
  @IsMongoId({ message: 'Attribute ID must be a valid MongoDB ObjectId' })
  attribute: string;

  @ApiProperty({ 
    description: 'Display order for this attribute within the group (0-based)',
    example: 0,
    minimum: 0
  })
  @IsNotEmpty()
  @IsNumber({}, { message: 'Order must be a number' })
  @Min(0, { message: 'Order must be a non-negative number' })
  order: number;
}
