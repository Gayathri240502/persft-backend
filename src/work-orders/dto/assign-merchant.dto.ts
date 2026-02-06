import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class AssignMerchantDto {
  @ApiProperty({
    description: 'Keycloak ID of the merchant to assign',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsString()
  @IsNotEmpty()
  merchantId: string;

  @ApiProperty({
    description: 'Optional notes for the assignment',
    example: 'Assigned due to expertise in furniture category',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UnassignMerchantDto {
  @ApiProperty({
    description: 'Optional notes for the unassignment',
    example: 'Merchant requested to be removed from this product',
    required: false,
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class MerchantAssignmentResponseDto {
  @ApiProperty({
    description: 'Success status of the operation',
    example: true,
  })
  success: boolean;

  @ApiProperty({
    description: 'Message describing the result',
    example: 'Merchant successfully assigned to product',
  })
  message: string;

  @ApiProperty({
    description: 'Updated product assignment details',
  })
  productAssignment: {
    productId: string;
    productName: string;
    assignedMerchantId?: string;
    assignedAt?: Date;
    assignedByName?: string;
  };
}
