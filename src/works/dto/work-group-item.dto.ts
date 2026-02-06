import { Type } from 'class-transformer';
import { IsArray, IsMongoId, IsNotEmpty, IsNumber, Min, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { WorkTaskItemDto } from './work-task-item.dto';

export class WorkGroupItemDto {
  @ApiProperty({
    description: 'Work group ID (MongoDB ObjectId)',
    example: '507f1f77bcf86cd799439011'
  })
  @IsNotEmpty()
  @IsMongoId({ message: 'Work Group ID must be a valid MongoDB ObjectId' })
  workGroup: string;

  @ApiProperty({
    description: 'Order position of the group (0-based)',
    example: 0,
    minimum: 0
  })
  @IsNotEmpty()
  @IsNumber({}, { message: 'Order must be a number' })
  @Min(0, { message: 'Order must be a non-negative number' })
  order: number;

  @ApiProperty({
    description: 'Array of work tasks within this work group',
    type: [WorkTaskItemDto]
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkTaskItemDto)
  workTasks: WorkTaskItemDto[];
}
