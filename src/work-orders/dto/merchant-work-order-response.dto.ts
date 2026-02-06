import { ApiProperty } from '@nestjs/swagger';
import { PoStatus } from '../schemas/work-order.schema';

export class MerchantProductResponseDto {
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
    description: 'Work group name',
    example: 'Furniture Assembly',
  })
  workGroupName: string;

  @ApiProperty({
    description: 'Work task name',
    example: 'Sofa Assembly',
  })
  workTaskName: string;

  @ApiProperty({
    description: 'Target days for completion',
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

  @ApiProperty({
    description: 'Date when product was assigned to merchant',
    example: '2024-01-15T09:00:00.000Z',
  })
  assignedAt: Date;

  @ApiProperty({
    description: 'Admin who assigned the product',
    example: 'admin@example.com',
  })
  assignedByName: string;

  @ApiProperty({
    description: 'PO status',
    enum: PoStatus,
    example: PoStatus.NOT_GENERATED,
  })
  poStatus: PoStatus;

  @ApiProperty({
    description: 'Whether PO is available for download',
    example: true,
  })
  poAvailable: boolean;
}

export class MerchantWorkOrderResponseDto {
  @ApiProperty({
    description: 'Work order ID',
    example: 'WO-12345-1640995200000',
  })
  workOrderId: string;

  @ApiProperty({
    description: 'Work order status',
    enum: ['pending', 'active', 'completed', 'cancelled'],
    example: 'active',
  })
  status: string;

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

  @ApiProperty({
    description: 'Products assigned to this merchant in this work order',
    type: [MerchantProductResponseDto],
  })
  assignedProducts: MerchantProductResponseDto[];

  @ApiProperty({
    description: 'Total number of products assigned to merchant',
    example: 3,
  })
  totalAssignedProducts: number;

  @ApiProperty({
    description: 'Creation timestamp',
    example: '2024-01-10T12:00:00.000Z',
  })
  createdAt: Date;
}

export class MerchantWorkOrderListResponseDto {
  @ApiProperty({
    description: 'List of work orders with assigned products',
    type: [MerchantWorkOrderResponseDto],
  })
  workOrders: MerchantWorkOrderResponseDto[];

  @ApiProperty({
    description: 'Total number of work orders with assigned products',
    example: 5,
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
    example: 1,
  })
  totalPages: number;
}

export class MerchantProductListResponseDto {
  @ApiProperty({
    description: 'List of all assigned products across work orders',
    type: [MerchantProductResponseDto],
  })
  products: (MerchantProductResponseDto & { workOrderId: string })[];

  @ApiProperty({
    description: 'Total number of assigned products',
    example: 15,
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
    example: 2,
  })
  totalPages: number;
}
