import { IsMongoId, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateWorkTaskDto {
  @ApiProperty({ description: 'Work task name', example: 'Install Hardwood Flooring' })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Work task description', example: 'Installation of engineered hardwood flooring including prep work' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ 
    description: 'Work group ID (MongoDB ObjectId) this task belongs to',
    example: '507f1f77bcf86cd799439011'
  })
  @IsNotEmpty()
  @IsMongoId({ message: 'Work Group ID must be a valid MongoDB ObjectId' })
  workGroup: string;

  @ApiProperty({ 
    description: 'Target days to complete the task',
    example: 5,
    minimum: 0,
    maximum: 365
  })
  @IsNotEmpty()
  @IsNumber({}, { message: 'Target days must be a number' })
  @Min(0, { message: 'Target days must be at least 0' })
  @Max(365, { message: 'Target days cannot exceed 365 days (1 year)' })
  targetDays: number;

  @ApiProperty({ 
    description: 'Buffer days allowed for the task',
    example: 2,
    minimum: 0,
    maximum: 180
  })
  @IsNotEmpty()
  @IsNumber({}, { message: 'Buffer days must be a number' })
  @Min(0, { message: 'Buffer days must be at least 0' })
  @Max(180, { message: 'Buffer days cannot exceed 180 days (6 months)' })
  bufferDays: number;

  @ApiProperty({ 
    description: 'Purchase Order (PO) days for the task materials',
    example: 14,
    minimum: 0,
    maximum: 180
  })
  @IsNotEmpty()
  @IsNumber({}, { message: 'PO days must be a number' })
  @Min(0, { message: 'PO days must be at least 0' })
  @Max(180, { message: 'PO days cannot exceed 180 days (6 months)' })
  poDays: number;
}
