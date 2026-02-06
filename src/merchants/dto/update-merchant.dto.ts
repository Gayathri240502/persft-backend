import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsMongoId, IsNumber, IsObject, IsOptional, IsPhoneNumber, IsString, Matches, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ContactDto, BankAccountDto } from './create-merchant.dto';

export class UpdateMerchantDto {
  @ApiPropertyOptional({ description: 'Merchant\'s first name', example: 'John' })
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiPropertyOptional({ description: 'Merchant\'s last name', example: 'Doe' })
  @IsString()
  @IsOptional()
  lastName?: string;

  @ApiPropertyOptional({ description: 'Username for login', example: 'john.merchant' })
  @IsString()
  @IsOptional()
  username?: string;

  @ApiPropertyOptional({ description: 'Merchant\'s email address', example: 'john@merchantshop.com' })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ description: 'Merchant\'s phone number (India format)', example: '+919876543210' })
  @IsPhoneNumber('IN')
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ 
    description: 'Password (min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 symbol)', 
    example: 'Merchant@123'
  })
  @IsString()
  @IsOptional()
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
    message: 'Password must be at least 8 characters long and include at least one uppercase letter, one lowercase letter, one number, and one special character'
  })
  password?: string;

  @ApiPropertyOptional({ description: 'Whether the account is enabled', example: true })
  @IsBoolean()
  @IsOptional()
  enabled?: boolean;

  @ApiPropertyOptional({ description: 'Business name', example: 'Merchant Shop' })
  @IsString()
  @IsOptional()
  businessName?: string;

  @ApiPropertyOptional({ description: 'Business address', example: '123 Merchant Street, Mumbai' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({ description: 'Category ID', example: '60d5f03de977a21fe8ec3e91' })
  @IsMongoId()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({ description: 'SubCategory ID', example: '60d5f03de977a21fe8ec3e92' })
  @IsMongoId()
  @IsOptional()
  subCategory?: string;

  @ApiPropertyOptional({ description: 'Pincode', example: '400001' })
  @IsString()
  @IsOptional()
  @Matches(/^\d{6}$/, { message: 'Pincode must be 6 digits' })
  pincode?: string;

  @ApiPropertyOptional({ description: 'State', example: 'Maharashtra' })
  @IsString()
  @IsOptional()
  state?: string;

  @ApiPropertyOptional({ description: 'Country', example: 'India' })
  @IsString()
  @IsOptional()
  country?: string;

  @ApiPropertyOptional({ description: 'Type of Entity', example: 'Private Limited' })
  @IsString()
  @IsOptional()
  typeOfEntity?: string;

  @ApiPropertyOptional({ description: 'PAN Number', example: 'ABCDE1234F' })
  @IsString()
  @IsOptional()
  @Matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, { message: 'Invalid PAN format. Expected format: ABCDE1234F' })
  panNumber?: string;

  @ApiPropertyOptional({ description: 'GST Number', example: '22ABCDE1234F1Z5' })
  @IsString()
  @IsOptional()
  @Matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, { message: 'Invalid GST format' })
  gstNumber?: string;

  @ApiPropertyOptional({ 
    description: 'Authorized Signatory Contact',
    type: 'object',
    properties: {
      name: { type: 'string', example: 'John Doe' },
      mobile: { type: 'string', example: '+919876543210' },
      email: { type: 'string', example: 'john@example.com' }
    }
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => ContactDto)
  authorizedSignatory?: ContactDto;

  @ApiPropertyOptional({ 
    description: 'Accounts Contact',
    type: 'object',
    properties: {
      name: { type: 'string', example: 'Jane Smith' },
      mobile: { type: 'string', example: '+919876543211' },
      email: { type: 'string', example: 'accounts@example.com' }
    }
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => ContactDto)
  accountsContact?: ContactDto;

  @ApiPropertyOptional({ 
    description: 'Delivery Contact',
    type: 'object',
    properties: {
      name: { type: 'string', example: 'Bob Johnson' },
      mobile: { type: 'string', example: '+919876543212' },
      email: { type: 'string', example: 'delivery@example.com' }
    }
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => ContactDto)
  deliveryContact?: ContactDto;

  @ApiPropertyOptional({ 
    description: 'Bank Account Details',
    type: 'object',
    properties: {
      bankName: { type: 'string', example: 'HDFC Bank' },
      accountNumber: { type: 'string', example: '12345678901234' },
      ifscCode: { type: 'string', example: 'HDFC0001234' },
      accountHolderName: { type: 'string', example: 'Merchant Shop' },
      branch: { type: 'string', example: 'Mumbai Branch' }
    }
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => BankAccountDto)
  bankAccountDetails?: BankAccountDto;

  @ApiPropertyOptional({ description: 'GST Percentage', example: 18 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  gstPercentage?: number;

  @ApiPropertyOptional({ description: 'Other Taxes', example: 5 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  otherTaxes?: number;

  @ApiPropertyOptional({ description: 'Packaging Charges', example: 100 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  packagingCharges?: number;

  @ApiPropertyOptional({ description: 'Insurance Charges', example: 50 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  insuranceCharges?: number;

  @ApiPropertyOptional({ description: 'Delivery Charges', example: 200 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  deliveryCharges?: number;

  @ApiPropertyOptional({ description: 'Installation Charges', example: 500 })
  @IsNumber()
  @IsOptional()
  @Min(0)
  installationCharges?: number;
}
