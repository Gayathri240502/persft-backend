import { ApiProperty } from '@nestjs/swagger';

export class CustomerDetails {
  @ApiProperty({ description: 'Customer ID', example: 'user_abc123' })
  id: string;

  @ApiProperty({ description: 'Customer username', example: 'john.doe' })
  username: string;

  @ApiProperty({ description: 'Customer full name', example: 'John Doe' })
  fullName: string;

  @ApiProperty({ description: 'Customer email', example: 'john.doe@example.com' })
  email: string;

  @ApiProperty({ description: 'Customer phone number', example: '+91 9876543210' })
  phone: string;
}

export class ProjectDetails {
  @ApiProperty({ description: 'Project ID', example: '507f1f77bcf86cd799439011' })
  id: string;

  @ApiProperty({ description: 'Project name', example: 'Modern Living Room Design' })
  name: string;
}

export class DesignPaymentResponseDto {
  @ApiProperty({ description: 'Design payment ID', example: '507f1f77bcf86cd799439011' })
  _id: string;

  @ApiProperty({ description: 'Customer ID', example: 'user_abc123' })
  customerId: string;

  @ApiProperty({ description: 'Project ID', example: '507f1f77bcf86cd799439011' })
  projectId: string;

  @ApiProperty({ description: 'Payment amount', example: 1999.99 })
  amount: number;

  @ApiProperty({ description: 'Order ID', example: 'order_MBIm0A2QiEupbS' })
  orderId: string;

  @ApiProperty({ description: 'Payment ID', example: 'pay_MBIm1fqnCHsfXg' })
  paymentId: string;

  @ApiProperty({ description: 'Payment signature', example: 'b2d63e7a1b6779642a2950e3e9c48c346647aeb0a5aae2e909f6546' })
  signature: string;

  @ApiProperty({ description: 'Valid until date', example: '2025-06-10T10:00:00.000Z' })
  validUntil: Date;

  @ApiProperty({ description: 'Whether the payment is still valid', example: true })
  isValid: boolean;

  @ApiProperty({ description: 'Creation timestamp', example: '2025-05-10T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp', example: '2025-05-10T10:00:00.000Z' })
  updatedAt: Date;

  @ApiProperty({ description: 'Customer details' })
  customer: CustomerDetails;

  @ApiProperty({ description: 'Project details' })
  project: ProjectDetails;
}
