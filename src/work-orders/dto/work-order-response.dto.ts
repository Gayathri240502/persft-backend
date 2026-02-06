import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WorkOrderStatus } from '../schemas/work-order.schema';

export class WorkTaskExecutionResponseDto {
  @ApiProperty({
    description: 'Work task ID',
    example: '507f1f77bcf86cd799439011',
  })
  workTaskId: string;

  @ApiProperty({
    description: 'Work task name',
    example: 'Design Review',
  })
  workTaskName: string;

  @ApiProperty({
    description: 'Target days for completion',
    example: 5,
  })
  targetDays: number;

  @ApiProperty({
    description: 'Buffer days',
    example: 2,
  })
  bufferDays: number;

  @ApiProperty({
    description: 'PO days',
    example: 1,
  })
  poDays: number;

  @ApiProperty({
    description: 'Expected start date',
    example: '2024-01-15T00:00:00.000Z',
  })
  expectedStartDate: Date;

  @ApiProperty({
    description: 'Expected end date',
    example: '2024-01-22T00:00:00.000Z',
  })
  expectedEndDate: Date;

  @ApiPropertyOptional({
    description: 'Actual start date',
    example: '2024-01-15T09:00:00.000Z',
  })
  actualStartDate?: Date;

  @ApiPropertyOptional({
    description: 'Actual end date',
    example: '2024-01-21T17:00:00.000Z',
  })
  actualEndDate?: Date;

  @ApiProperty({
    description: 'Current status of the work task',
    enum: WorkOrderStatus,
    example: WorkOrderStatus.ACTIVE,
  })
  status: WorkOrderStatus;

  @ApiPropertyOptional({
    description: 'Additional notes',
    example: 'Task is progressing well',
  })
  notes?: string;

  @ApiPropertyOptional({
    description: 'User who last updated this task',
    example: 'admin@example.com',
  })
  lastUpdatedBy?: string;

  @ApiPropertyOptional({
    description: 'Last update timestamp',
    example: '2024-01-16T10:30:00.000Z',
  })
  lastUpdatedAt?: Date;
}

export class WorkGroupExecutionResponseDto {
  @ApiProperty({
    description: 'Work group ID',
    example: '507f1f77bcf86cd799439011',
  })
  workGroupId: string;

  @ApiProperty({
    description: 'Work group name',
    example: 'Design Phase',
  })
  workGroupName: string;

  @ApiProperty({
    description: 'Expected start date',
    example: '2024-01-15T00:00:00.000Z',
  })
  expectedStartDate: Date;

  @ApiProperty({
    description: 'Expected end date',
    example: '2024-01-30T00:00:00.000Z',
  })
  expectedEndDate: Date;

  @ApiPropertyOptional({
    description: 'Actual start date',
    example: '2024-01-15T09:00:00.000Z',
  })
  actualStartDate?: Date;

  @ApiPropertyOptional({
    description: 'Actual end date',
    example: '2024-01-29T17:00:00.000Z',
  })
  actualEndDate?: Date;

  @ApiProperty({
    description: 'Current status of the work group',
    enum: WorkOrderStatus,
    example: WorkOrderStatus.ACTIVE,
  })
  status: WorkOrderStatus;

  @ApiProperty({
    description: 'Work tasks in this group',
    type: [WorkTaskExecutionResponseDto],
  })
  workTasks: WorkTaskExecutionResponseDto[];

  @ApiPropertyOptional({
    description: 'Additional notes',
    example: 'Group is on track',
  })
  notes?: string;

  @ApiPropertyOptional({
    description: 'User who last updated this group',
    example: 'admin@example.com',
  })
  lastUpdatedBy?: string;

  @ApiPropertyOptional({
    description: 'Last update timestamp',
    example: '2024-01-16T10:30:00.000Z',
  })
  lastUpdatedAt?: Date;
}

export class MatchedProductResponseDto {
  @ApiProperty({
    description: 'OBS Brand Good ID',
    example: 'OBS-12345',
  })
  obsBrandGoodId: string;

  @ApiProperty({
    description: 'Coohom ID',
    example: 'CH-67890',
  })
  coohomId: string;

  @ApiProperty({
    description: 'Product ID',
    example: '507f1f77bcf86cd799439011',
  })
  productId: string;

  @ApiProperty({
    description: 'Product name',
    example: 'Modern Sofa',
  })
  productName: string;

  @ApiProperty({
    description: 'Work group ID',
    example: '507f1f77bcf86cd799439011',
  })
  workGroupId: string;

  @ApiProperty({
    description: 'Work group name',
    example: 'Furniture Assembly',
  })
  workGroupName: string;

  @ApiProperty({
    description: 'Work task ID',
    example: '507f1f77bcf86cd799439011',
  })
  workTaskId: string;

  @ApiProperty({
    description: 'Work task name',
    example: 'Sofa Assembly',
  })
  workTaskName: string;

  @ApiProperty({
    description: 'Target days',
    example: 3,
  })
  targetDays: number;

  @ApiProperty({
    description: 'Buffer days',
    example: 1,
  })
  bufferDays: number;

  @ApiProperty({
    description: 'PO days',
    example: 2,
  })
  poDays: number;
}

export class UnmatchedItemResponseDto {
  @ApiProperty({
    description: 'OBS Brand Good ID that could not be matched',
    example: 'OBS-99999',
  })
  obsBrandGoodId: string;

  @ApiPropertyOptional({
    description: 'Reason for not matching',
    example: 'Product not found in catalog',
  })
  reason?: string;
}

export class WorksSnapshotResponseDto {
  @ApiProperty({
    description: 'Works document ID',
    example: '507f1f77bcf86cd799439011',
  })
  worksId: string;

  @ApiProperty({
    description: 'Works document name',
    example: 'Standard Interior Works',
  })
  worksName: string;

  @ApiProperty({
    description: 'Timestamp when works was captured',
    example: '2024-01-10T12:00:00.000Z',
  })
  capturedAt: Date;
}

export class POScheduleResponseDto {
  @ApiProperty({
    description: 'Work task ID',
    example: '507f1f77bcf86cd799439011',
  })
  workTaskId: string;

  @ApiProperty({
    description: 'Work task name',
    example: 'Material Procurement',
  })
  workTaskName: string;

  @ApiProperty({
    description: 'PO days',
    example: 3,
  })
  poDays: number;

  @ApiProperty({
    description: 'Expected PO date',
    example: '2024-01-12T00:00:00.000Z',
  })
  expectedPODate: Date;

  @ApiPropertyOptional({
    description: 'Actual PO date',
    example: '2024-01-12T14:30:00.000Z',
  })
  actualPODate?: Date;

  @ApiProperty({
    description: 'PO status',
    enum: WorkOrderStatus,
    example: WorkOrderStatus.COMPLETED,
  })
  status: WorkOrderStatus;

  @ApiPropertyOptional({
    description: 'PO notes',
    example: 'PO submitted successfully',
  })
  notes?: string;
}

export class WorkOrderResponseDto {
  @ApiProperty({
    description: 'Work order ID',
    example: 'WO-12345-1640995200000',
  })
  workOrderId: string;

  @ApiProperty({
    description: 'Design order ID',
    example: 'DO-12345-1640995200000',
  })
  designOrderId: string;

  @ApiProperty({
    description: 'Customer ID',
    example: '507f1f77bcf86cd799439011',
  })
  customerId: string;

  @ApiProperty({
    description: 'Customer email',
    example: 'customer@example.com',
  })
  customerEmail: string;

  @ApiProperty({
    description: 'Customer first name',
    example: 'John',
  })
  customerFirstName: string;

  @ApiProperty({
    description: 'Customer last name',
    example: 'Doe',
  })
  customerLastName: string;

  @ApiProperty({
    description: 'Customer username',
    example: 'johndoe',
  })
  customerUsername: string;

  @ApiPropertyOptional({
    description: 'Project ID',
    example: '507f1f77bcf86cd799439011',
  })
  projectId?: string;

  @ApiPropertyOptional({
    description: 'Project name',
    example: 'Modern Living Room Design',
  })
  projectName?: string;

  @ApiProperty({
    description: 'Expected start date',
    example: '2024-01-15T00:00:00.000Z',
  })
  expectedStartDate: Date;

  @ApiProperty({
    description: 'Expected completion date',
    example: '2024-03-15T00:00:00.000Z',
  })
  expectedCompletionDate: Date;

  @ApiPropertyOptional({
    description: 'Actual start date',
    example: '2024-01-15T09:00:00.000Z',
  })
  actualStartDate?: Date;

  @ApiPropertyOptional({
    description: 'Actual completion date',
    example: '2024-03-14T17:00:00.000Z',
  })
  actualCompletionDate?: Date;

  @ApiProperty({
    description: 'Overall work order status',
    enum: WorkOrderStatus,
    example: WorkOrderStatus.ACTIVE,
  })
  overallStatus: WorkOrderStatus;

  @ApiProperty({
    description: 'Execution plan with work groups and tasks',
    type: [WorkGroupExecutionResponseDto],
  })
  executionPlan: WorkGroupExecutionResponseDto[];

  @ApiProperty({
    description: 'PO schedule',
    type: [POScheduleResponseDto],
  })
  poSchedule: POScheduleResponseDto[];

  @ApiProperty({
    description: 'Items that could not be matched with products',
    type: [UnmatchedItemResponseDto],
  })
  unmatchedItems: UnmatchedItemResponseDto[];

  @ApiProperty({
    description: 'Products matched with work tasks',
    type: [MatchedProductResponseDto],
  })
  matchedProducts: MatchedProductResponseDto[];

  @ApiProperty({
    description: 'Snapshot of works document used',
    type: WorksSnapshotResponseDto,
  })
  worksSnapshot: WorksSnapshotResponseDto;

  @ApiProperty({
    description: 'Whether work order is archived',
    example: false,
  })
  isArchived: boolean;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2024-01-10T12:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Last update timestamp',
    example: '2024-01-16T10:30:00.000Z',
  })
  updatedAt: Date;
}

export class WorkOrderListResponseDto {
  @ApiProperty({
    description: 'List of work orders',
    type: [WorkOrderResponseDto],
  })
  workOrders: WorkOrderResponseDto[];

  @ApiProperty({
    description: 'Total number of work orders matching the query',
    example: 150,
  })
  total: number;

  @ApiProperty({
    description: 'Current page number',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: 'Number of items per page',
    example: 10,
  })
  limit: number;

  @ApiProperty({
    description: 'Total number of pages',
    example: 15,
  })
  totalPages: number;
}
