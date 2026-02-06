import { IsMongoId, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ProjectSelectionDto {
  @ApiProperty({
    description: 'Residence type ID (MongoDB ObjectId)',
    example: '507f1f77bcf86cd799439011'
  })
  @IsNotEmpty()
  @IsMongoId({ message: 'Residence Type ID must be a valid MongoDB ObjectId' })
  residenceType: string;

  @ApiProperty({
    description: 'Room type ID (MongoDB ObjectId)',
    example: '507f1f77bcf86cd799439012'
  })
  @IsNotEmpty()
  @IsMongoId({ message: 'Room Type ID must be a valid MongoDB ObjectId' })
  roomType: string;

  @ApiProperty({
    description: 'Theme ID (MongoDB ObjectId)',
    example: '507f1f77bcf86cd799439013'
  })
  @IsNotEmpty()
  @IsMongoId({ message: 'Theme ID must be a valid MongoDB ObjectId' })
  theme: string;

  @ApiProperty({
    description: 'Design ID (MongoDB ObjectId)',
    example: '507f1f77bcf86cd799439014'
  })
  @IsNotEmpty()
  @IsMongoId({ message: 'Design ID must be a valid MongoDB ObjectId' })
  design: string;
}
