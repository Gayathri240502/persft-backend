import { ApiProperty } from '@nestjs/swagger';
import { DesignOrderStatus, PaymentStage } from '../schemas/design-order.schema';

export class PaymentStageInfoDto {
  @ApiProperty({ enum: PaymentStage })
  stage: PaymentStage;

  @ApiProperty()
  percentage: number;

  @ApiProperty()
  amount: number;

  @ApiProperty({ enum: ['pending', 'processing', 'completed', 'failed'] })
  status: 'pending' | 'processing' | 'completed' | 'failed';

  @ApiProperty({ required: false })
  paymentId?: string;

  @ApiProperty({ required: false })
  paymentOrderId?: string;

  @ApiProperty({ required: false })
  paymentTimestamp?: Date;

  @ApiProperty({ required: false })
  razorpayOrderId?: string;

  @ApiProperty({ required: false })
  razorpayPaymentId?: string;

  @ApiProperty({ required: false })
  signature?: string;

  @ApiProperty()
  attempts: number;

  @ApiProperty({ required: false })
  lastAttemptAt?: Date;

  @ApiProperty({ required: false })
  completedAt?: Date;

  @ApiProperty({ required: false })
  failedAt?: Date;
}

export class PaymentConfigurationDto {
  @ApiProperty()
  bookingPercentage: number;

  @ApiProperty()
  processingPercentage: number;

  @ApiProperty()
  preDeliveryPercentage: number;

  @ApiProperty()
  completionPercentage: number;
}

export class DesignOrderResponseDto {
  @ApiProperty()
  orderId: string;

  @ApiProperty()
  customerId: string;

  @ApiProperty()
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

  @ApiProperty()
  projectId: string;

  @ApiProperty({ enum: DesignOrderStatus })
  status: DesignOrderStatus;

  @ApiProperty({ required: false })
  designId?: string;

  @ApiProperty({ required: false })
  designLink?: string;

  @ApiProperty({ required: false })
  clewId?: string;

  @ApiProperty({ required: false })
  prototypeRoomId?: string;

  @ApiProperty({ type: 'object', additionalProperties: true })
  designData: any;

  @ApiProperty({ type: [Object] })
  orderItems: any[];

  @ApiProperty()
  totalAmount: number;

  @ApiProperty()
  totalPaidAmount: number;

  @ApiProperty({ enum: PaymentStage, required: false })
  currentPaymentStage?: PaymentStage;

  @ApiProperty({ type: [PaymentStageInfoDto] })
  paymentStages: PaymentStageInfoDto[];

  @ApiProperty({ type: PaymentConfigurationDto })
  paymentConfiguration: PaymentConfigurationDto;

  @ApiProperty({ required: false })
  lastPaymentAttemptAt?: Date;

  @ApiProperty()
  totalPaymentAttempts: number;

  @ApiProperty()
  isArchived: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class DesignOrderListResponseDto {
  @ApiProperty({ type: [DesignOrderResponseDto] })
  orders: DesignOrderResponseDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}

export class DesignOrderPaymentsResponseDto {
  @ApiProperty()
  orderId: string;

  @ApiProperty({ type: [PaymentStageInfoDto] })
  paymentStages: PaymentStageInfoDto[];

  @ApiProperty()
  totalAmount: number;

  @ApiProperty()
  totalPaidAmount: number;

  @ApiProperty({ type: PaymentConfigurationDto })
  paymentConfiguration: PaymentConfigurationDto;

  @ApiProperty()
  totalPaymentAttempts: number;

  @ApiProperty({ required: false })
  lastPaymentAttemptAt?: Date;
}
