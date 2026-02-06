import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsMongoId, IsNumber, IsObject, IsOptional, IsString } from 'class-validator';

export class MerchantDto {
  @ApiProperty({ description: 'User ID', example: '60d5f03de977a21fe8ec3e90' })
  @IsMongoId()
  id: string;

  @ApiProperty({ description: 'Keycloak ID', example: '7b6fd195-0e73-4b73-8b34-4aebad710a0c' })
  @IsString()
  keycloakId: string;

  @ApiProperty({ description: 'First name', example: 'John' })
  @IsString()
  firstName: string;

  @ApiProperty({ description: 'Last name', example: 'Doe' })
  @IsString()
  lastName: string;

  @ApiProperty({ description: 'Username', example: 'john.merchant' })
  @IsString()
  username: string;

  @ApiProperty({ description: 'Email address', example: 'john@merchantshop.com' })
  @IsString()
  email: string;

  @ApiProperty({ description: 'Phone number', example: '+919876543210' })
  @IsString()
  phone: string;

  @ApiProperty({ description: 'User roles', example: ['merchant'] })
  @IsString({ each: true })
  role: string[];

  @ApiProperty({ description: 'Whether the account is enabled', example: true })
  @IsBoolean()
  enabled: boolean;

  @ApiProperty({ description: 'Business name', example: 'Merchant Shop' })
  @IsString()
  businessName: string;

  @ApiProperty({ description: 'Business address', example: '123 Merchant Street, Mumbai', required: false })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ description: 'Category ID', example: '60d5f03de977a21fe8ec3e91', required: false })
  @IsMongoId()
  @IsOptional()
  category?: string;

  @ApiProperty({ description: 'Category name', example: 'Retail', required: false })
  @IsString()
  @IsOptional()
  categoryName?: string;

  @ApiProperty({ description: 'Subcategory ID', example: '60d5f03de977a21fe8ec3e92', required: false })
  @IsMongoId()
  @IsOptional()
  subCategory?: string;

  @ApiProperty({ description: 'Subcategory name', example: 'Electronics', required: false })
  @IsString()
  @IsOptional()
  subCategoryName?: string;

  @ApiProperty({ description: 'Pincode', example: '400001', required: false })
  @IsString()
  @IsOptional()
  pincode?: string;

  @ApiProperty({ description: 'State', example: 'Maharashtra', required: false })
  @IsString()
  @IsOptional()
  state?: string;

  @ApiProperty({ description: 'Country', example: 'India', required: false })
  @IsString()
  @IsOptional()
  country?: string;

  @ApiProperty({ description: 'Type of Entity', example: 'Private Limited', required: false })
  @IsString()
  @IsOptional()
  typeOfEntity?: string;

  @ApiProperty({ description: 'PAN Number', example: 'ABCDE1234F', required: false })
  @IsString()
  @IsOptional()
  panNumber?: string;

  @ApiProperty({ description: 'GST Number', example: '22ABCDE1234F1Z5', required: false })
  @IsString()
  @IsOptional()
  gstNumber?: string;

  @ApiProperty({ 
    description: 'Authorized Signatory Contact', 
    required: false
  })
  @IsObject()
  @IsOptional()
  authorizedSignatory?: {
    name?: string;
    mobile?: string;
    email?: string;
  };

  @ApiProperty({ 
    description: 'Accounts Contact', 
    required: false
  })
  @IsObject()
  @IsOptional()
  accountsContact?: {
    name?: string;
    mobile?: string;
    email?: string;
  };

  @ApiProperty({ 
    description: 'Delivery Contact', 
    required: false
  })
  @IsObject()
  @IsOptional()
  deliveryContact?: {
    name?: string;
    mobile?: string;
    email?: string;
  };

  @ApiProperty({ 
    description: 'Bank Account Details', 
    required: false
  })
  @IsObject()
  @IsOptional()
  bankAccountDetails?: {
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    accountHolderName?: string;
    branch?: string;
  };

  @ApiProperty({ description: 'GST Percentage', example: 18, required: false })
  @IsNumber()
  @IsOptional()
  gstPercentage?: number;

  @ApiProperty({ description: 'Other Taxes', example: 5, required: false })
  @IsNumber()
  @IsOptional()
  otherTaxes?: number;

  @ApiProperty({ description: 'Packaging Charges', example: 100, required: false })
  @IsNumber()
  @IsOptional()
  packagingCharges?: number;

  @ApiProperty({ description: 'Insurance Charges', example: 50, required: false })
  @IsNumber()
  @IsOptional()
  insuranceCharges?: number;

  @ApiProperty({ description: 'Delivery Charges', example: 200, required: false })
  @IsNumber()
  @IsOptional()
  deliveryCharges?: number;

  @ApiProperty({ description: 'Installation Charges', example: 500, required: false })
  @IsNumber()
  @IsOptional()
  installationCharges?: number;

  @ApiProperty({ description: 'Whether the user is archived', example: false })
  @IsBoolean()
  archive: boolean;

  @ApiProperty({ description: 'Created timestamp', type: Date })
  @Type(() => Date)
  @IsDate()
  createdAt: Date;

  @ApiProperty({ description: 'Last updated timestamp', type: Date })
  @Type(() => Date)
  @IsDate()
  updatedAt: Date;
}

export class MerchantListResponseDto {
  @ApiProperty({ type: [MerchantDto] })
  @Type(() => MerchantDto)
  merchants: MerchantDto[];

  @ApiProperty({ description: 'Total count of merchants', example: 100 })
  @IsNumber()
  total: number;
}

export class MerchantResponseDto {
  @ApiProperty({ type: MerchantDto })
  @IsObject()
  @Type(() => MerchantDto)
  merchant: MerchantDto;
}
