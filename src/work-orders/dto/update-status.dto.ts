import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsDateString, IsString, MaxLength } from 'class-validator';
import { WorkOrderStatus } from '../schemas/work-order.schema';

export class UpdateWorkTaskStatusDto {
  @ApiProperty({
    description: 'New status for the work task',
    enum: WorkOrderStatus,
    example: WorkOrderStatus.ACTIVE,
  })
  @IsEnum(WorkOrderStatus)
  status: WorkOrderStatus;

  @ApiPropertyOptional({
    description: 'Actual start date (ISO string)',
    example: '2024-01-15T09:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  actualStartDate?: string;

  @ApiPropertyOptional({
    description: 'Actual end date (ISO string)',
    example: '2024-01-21T17:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  actualEndDate?: string;

  @ApiPropertyOptional({
    description: 'Additional notes about the status update',
    example: 'Task completed ahead of schedule',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class UpdateWorkGroupStatusDto {
  @ApiProperty({
    description: 'New status for the work group',
    enum: WorkOrderStatus,
    example: WorkOrderStatus.COMPLETED,
  })
  @IsEnum(WorkOrderStatus)
  status: WorkOrderStatus;

  @ApiPropertyOptional({
    description: 'Actual start date (ISO string)',
    example: '2024-01-15T09:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  actualStartDate?: string;

  @ApiPropertyOptional({
    description: 'Actual end date (ISO string)',
    example: '2024-01-30T17:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  actualEndDate?: string;

  @ApiPropertyOptional({
    description: 'Additional notes about the status update',
    example: 'All tasks in group completed successfully',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class StatusUpdateResponseDto {
  @ApiProperty({
    description: 'Success status',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'Response message',
    example: 'Work task status updated successfully',
  })
  message: string;

  @ApiPropertyOptional({
    description: 'Updated work order details',
  })
  workOrder?: any; // Will be WorkOrderResponseDto but avoiding circular import
}
