import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsNumber, IsObject, IsOptional, IsString } from 'class-validator';

export class ShopDto {
  @ApiProperty({ description: 'User ID', example: '60d5f03de977a21fe8ec3e90' })
  @IsString()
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

  @ApiProperty({ description: 'Username', example: 'johns.shop' })
  @IsString()
  username: string;

  @ApiProperty({ description: 'Email address', example: 'john@shopname.com' })
  @IsString()
  email: string;

  @ApiProperty({ description: 'Phone number', example: '+919876543210' })
  @IsString()
  phone: string;

  @ApiProperty({ description: 'User roles', example: ['shop'] })
  @IsString({ each: true })
  role: string[];

  @ApiProperty({ description: 'Whether the account is enabled', example: true })
  @IsBoolean()
  enabled: boolean;

  @ApiProperty({ description: 'Shop owner name', example: 'Jane Smith', required: false })
  @IsString()
  @IsOptional()
  ownerName?: string;

  @ApiProperty({ description: 'Country ID', example: '60d5f03de977a21fe8ec3e91', required: false })
  @IsString()
  @IsOptional()
  country?: string;

  @ApiProperty({ description: 'Country name', example: 'India', required: false })
  @IsString()
  @IsOptional()
  countryName?: string;

  @ApiProperty({ description: 'State ID', example: '60d5f03de977a21fe8ec3e92', required: false })
  @IsString()
  @IsOptional()
  state?: string;

  @ApiProperty({ description: 'State name', example: 'Maharashtra', required: false })
  @IsString()
  @IsOptional()
  stateName?: string;

  @ApiProperty({ description: 'City ID', example: '60d5f03de977a21fe8ec3e93', required: false })
  @IsString()
  @IsOptional()
  city?: string;

  @ApiProperty({ description: 'City name', example: 'Mumbai', required: false })
  @IsString()
  @IsOptional()
  cityName?: string;

  @ApiProperty({ description: 'Shop address', example: '123 Shop Street, Mumbai', required: false })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ description: 'Category ID', example: '60d5f03de977a21fe8ec3e94', required: false })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiProperty({ description: 'Category name', example: 'Retail', required: false })
  @IsString()
  @IsOptional()
  categoryName?: string;

  @ApiProperty({ description: 'Subcategory ID', example: '60d5f03de977a21fe8ec3e95', required: false })
  @IsString()
  @IsOptional()
  subCategory?: string;

  @ApiProperty({ description: 'Subcategory name', example: 'Electronics', required: false })
  @IsString()
  @IsOptional()
  subCategoryName?: string;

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

export class ShopListResponseDto {
  @ApiProperty({ type: [ShopDto] })
  @Type(() => ShopDto)
  shops: ShopDto[];

  @ApiProperty({ description: 'Total count of shops', example: 100 })
  @IsNumber()
  total: number;
}

export class ShopResponseDto {
  @ApiProperty({ type: ShopDto })
  @IsObject()
  @Type(() => ShopDto)
  shop: ShopDto;
}
