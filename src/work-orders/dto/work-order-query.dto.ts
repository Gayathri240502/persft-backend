import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsDateString, IsInt, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { WorkOrderStatus } from '../schemas/work-order.schema';

export class WorkOrderQueryDto {
  @ApiPropertyOptional({
    description: 'Page number for pagination',
    example: 1,
    minimum: 1,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Number of items per page',
    example: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Filter by overall work order status',
    enum: WorkOrderStatus,
    example: WorkOrderStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(WorkOrderStatus)
  status?: WorkOrderStatus;

  @ApiPropertyOptional({
    description: 'Filter by customer ID',
    example: '507f1f77bcf86cd799439011',
  })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiPropertyOptional({
    description: 'Filter by customer email',
    example: 'customer@example.com',
  })
  @IsOptional()
  @IsString()
  customerEmail?: string;

  @ApiPropertyOptional({
    description: 'Filter by design order ID',
    example: 'DO-12345-1640995200000',
  })
  @IsOptional()
  @IsString()
  designOrderId?: string;

  @ApiPropertyOptional({
    description: 'Filter by work order ID',
    example: 'WO-12345-1640995200000',
  })
  @IsOptional()
  @IsString()
  workOrderId?: string;

  @ApiPropertyOptional({
    description: 'Filter by project ID',
    example: '507f1f77bcf86cd799439011',
  })
  @IsOptional()
  @IsString()
  projectId?: string;

  @ApiPropertyOptional({
    description: 'Filter work orders created after this date',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  createdAfter?: string;

  @ApiPropertyOptional({
    description: 'Filter work orders created before this date',
    example: '2024-12-31T23:59:59.999Z',
  })
  @IsOptional()
  @IsDateString()
  createdBefore?: string;

  @ApiPropertyOptional({
    description: 'Filter work orders with expected completion after this date',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  expectedCompletionAfter?: string;

  @ApiPropertyOptional({
    description: 'Filter work orders with expected completion before this date',
    example: '2024-12-31T23:59:59.999Z',
  })
  @IsOptional()
  @IsDateString()
  expectedCompletionBefore?: string;

  @ApiPropertyOptional({
    description: 'Search term for work order ID, customer email, or project name',
    example: 'WO-12345',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Include archived work orders',
    example: false,
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true')
  includeArchived?: boolean = false;
}
