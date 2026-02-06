import { IsMongoId, IsNotEmpty, IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class WorkTaskItemDto {
  @ApiProperty({
    description: 'Work task ID (MongoDB ObjectId)',
    example: '507f1f77bcf86cd799439011'
  })
  @IsNotEmpty()
  @IsMongoId({ message: 'Work Task ID must be a valid MongoDB ObjectId' })
  workTask: string;

  @ApiProperty({
    description: 'Order position of the task (0-based)',
    example: 0,
    minimum: 0
  })
  @IsNotEmpty()
  @IsNumber({}, { message: 'Order must be a number' })
  @Min(0, { message: 'Order must be a non-negative number' })
  order: number;
}
