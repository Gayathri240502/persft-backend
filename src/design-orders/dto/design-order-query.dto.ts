import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber, IsEnum, Min, Max } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { DesignOrderStatus, PaymentStage } from '../schemas/design-order.schema';

export class DesignOrderQueryDto {
  @ApiProperty({ required: false, default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ required: false, default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiProperty({ required: false, description: 'Filter by customer ID' })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiProperty({ required: false, description: 'Filter by customer email' })
  @IsOptional()
  @IsString()
  customerEmail?: string;

  @ApiProperty({ required: false, description: 'Filter by project ID' })
  @IsOptional()
  @IsString()
  projectId?: string;

  @ApiProperty({ required: false, enum: DesignOrderStatus, description: 'Filter by order status' })
  @IsOptional()
  @IsEnum(DesignOrderStatus)
  status?: DesignOrderStatus;

  @ApiProperty({ required: false, enum: PaymentStage, description: 'Filter by current payment stage' })
  @IsOptional()
  @IsEnum(PaymentStage)
  currentPaymentStage?: PaymentStage;

  @ApiProperty({ required: false, description: 'Filter by archived status', default: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  isArchived?: boolean = false;

  @ApiProperty({ required: false, description: 'Search by order ID' })
  @IsOptional()
  @IsString()
  orderId?: string;

  @ApiProperty({ required: false, description: 'Sort by field', enum: ['createdAt', 'updatedAt', 'totalAmount', 'orderId'] })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiProperty({ required: false, description: 'Sort order', enum: ['asc', 'desc'] })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';
}
