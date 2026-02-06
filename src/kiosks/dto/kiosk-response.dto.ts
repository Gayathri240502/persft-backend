import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsNumber, IsObject, IsOptional, IsString, IsArray } from 'class-validator';

export class KioskDto {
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

  @ApiProperty({ description: 'Username', example: 'johndoe_kiosk' })
  @IsString()
  username: string;

  @ApiProperty({ description: 'Email address', example: 'kiosk@example.com' })
  @IsString()
  email: string;

  @ApiProperty({ description: 'Phone number', example: '+919876543210' })
  @IsString()
  phone: string;

  @ApiProperty({ description: 'User role', example: ['kiosk'] })
  @IsArray()
  role: string[];

  @ApiProperty({ description: 'Account status', example: true })
  @IsBoolean()
  enabled: boolean;

  @ApiProperty({ description: 'Kiosk description', example: 'Main entrance kiosk', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Country ID', example: '60d5f03de977a21fe8ec3e90', required: false })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiProperty({ description: 'Country name', example: 'India', required: false })
  @IsOptional()
  @IsString()
  countryName?: string;

  @ApiProperty({ description: 'State ID', example: '60d5f03de977a21fe8ec3e91', required: false })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiProperty({ description: 'State name', example: 'Maharashtra', required: false })
  @IsOptional()
  @IsString()
  stateName?: string;

  @ApiProperty({ description: 'City ID', example: '60d5f03de977a21fe8ec3e92', required: false })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiProperty({ description: 'City name', example: 'Mumbai', required: false })
  @IsOptional()
  @IsString()
  cityName?: string;

  @ApiProperty({
    description: 'Address',
    example: '123 Main St, Building A, Floor 1',
    required: false,
  })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({
    description: 'Project IDs associated with this kiosk',
    type: [String],
    example: ['60d5f03de977a21fe8ec3e93', '60d5f03de977a21fe8ec3e94'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  projects?: string[];
  
  @ApiProperty({
    description: 'Project names associated with this kiosk',
    type: [String],
    example: ['Project A', 'Project B'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  projectNames?: string[];

  @ApiProperty({ description: 'Created at', type: Date })
  @IsDate()
  @Type(() => Date)
  createdAt: Date;

  @ApiProperty({ description: 'Updated at', type: Date })
  @IsDate()
  @Type(() => Date)
  updatedAt: Date;

  @ApiProperty({ description: 'Soft delete status', example: false })
  @IsBoolean()
  archive: boolean;
}

export class KioskListResponseDto {
  @ApiProperty({ type: [KioskDto] })
  @Type(() => KioskDto)
  kiosks: KioskDto[];

  @ApiProperty({ description: 'Total count of kiosks', example: 100 })
  @IsNumber()
  total: number;
}

export class KioskResponseDto {
  @ApiProperty({ type: KioskDto })
  @IsObject()
  @Type(() => KioskDto)
  kiosk: KioskDto;
}
