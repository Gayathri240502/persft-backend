import { IsMongoId, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AttributeValueDto {
  @ApiProperty({ 
    description: 'Attribute ID (MongoDB ObjectId)', 
    example: '507f1f77bcf86cd799439015' 
  })
  @IsNotEmpty()
  @IsMongoId({ message: 'Attribute ID must be a valid MongoDB ObjectId' })
  attribute: string;

  @ApiProperty({ 
    description: 'Value for the specified attribute',
    example: 'Blue',
    examples: ['Blue', '42', 'true', '#FF5733', 'user@example.com']
  })
  @IsNotEmpty()
  @IsString()
  value: string;
}
