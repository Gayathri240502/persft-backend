import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsMongoId, IsNotEmpty, IsNumber, IsObject, IsOptional, IsPhoneNumber, IsString, Matches, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class ContactDto {
  @ApiPropertyOptional({ description: 'Contact Name', example: 'John Doe' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ description: 'Contact Mobile', example: '+919876543210' })
  @IsPhoneNumber('IN')
  @IsOptional()
  mobile?: string;

  @ApiPropertyOptional({ description: 'Contact Email', example: 'contact@example.com' })
  @IsEmail()
  @IsOptional()
  email?: string;
}

export class BankAccountDto {
  @ApiPropertyOptional({ description: 'Bank Name', example: 'HDFC Bank' })
  @IsString()
  @IsOptional()
  bankName?: string;

  @ApiPropertyOptional({ description: 'Account Number', example: '12345678901234' })
  @IsString()
  @IsOptional()
  accountNumber?: string;

  @ApiPropertyOptional({ description: 'IFSC Code', example: 'HDFC0001234' })
  @IsString()
  @IsOptional()
  @Matches(/^[A-Z]{4}0[A-Z0-9]{6}$/, { message: 'Invalid IFSC Code format' })
  ifscCode?: string;

  @ApiPropertyOptional({ description: 'Account Holder Name', example: 'Merchant Shop' })
  @IsString()
  @IsOptional()
  accountHolderName?: string;

  @ApiPropertyOptional({ description: 'Branch', example: 'Mumbai Branch' })
  @IsString()
  @IsOptional()
  branch?: string;
}

export class CreateMerchantDto {
  @ApiProperty({ description: 'Merchant\'s first name', example: 'John' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ description: 'Merchant\'s last name', example: 'Doe' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ description: 'Username for login', example: 'john.merchant' })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty({ description: 'Merchant\'s email address', example: 'john@merchantshop.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ description: 'Merchant\'s phone number (India format)', example: '+919876543210' })
  @IsPhoneNumber('IN')
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ 
    description: 'Password (min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 symbol)', 
    example: 'Merchant@123'
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
    message: 'Password must be at least 8 characters long and include at least one uppercase letter, one lowercase letter, one number, and one special character'
  })
  password: string;

  @ApiProperty({ description: 'Business name', example: 'Merchant Shop' })
  @IsString()
  @IsNotEmpty()
  businessName: string;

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

  @ApiProperty({ description: 'PAN Number', example: 'ABCDE1234F' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, { message: 'Invalid PAN format. Expected format: ABCDE1234F' })
  panNumber: string;

  @ApiProperty({ description: 'GST Number', example: '22ABCDE1234F1Z5' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, { message: 'Invalid GST format' })
  gstNumber: string;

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
