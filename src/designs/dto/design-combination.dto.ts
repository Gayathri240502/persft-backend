import { IsMongoId, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for a design combination which represents a combination of residence type, room type, and theme
 */
export class DesignCombinationDto {
  @ApiProperty({ 
    description: 'Residence type ID (MongoDB ObjectId)', 
    example: '507f1f77bcf86cd799439011'
  })
  @IsNotEmpty()
  @IsMongoId()
  residenceType: string;

  @ApiProperty({ 
    description: 'Room type ID (MongoDB ObjectId)', 
    example: '507f1f77bcf86cd799439012'
  })
  @IsNotEmpty()
  @IsMongoId()
  roomType: string;

  @ApiProperty({ 
    description: 'Theme ID (MongoDB ObjectId)', 
    example: '507f1f77bcf86cd799439013'
  })
  @IsNotEmpty()
  @IsMongoId()
  theme: string;
}
