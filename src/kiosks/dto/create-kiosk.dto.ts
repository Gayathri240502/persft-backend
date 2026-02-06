import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsEmail,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateKioskDto {
  @ApiProperty({ description: 'First name', example: 'John' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  firstName: string;

  @ApiProperty({ description: 'Last name', example: 'Doe' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  lastName: string;

  @ApiProperty({ description: 'Username', example: 'johndoe_kiosk' })
  @IsNotEmpty()
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  username: string;

  @ApiProperty({ description: 'Email address', example: 'kiosk@example.com' })
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'Phone number', example: '+919876543210' })
  @IsNotEmpty()
  @IsString()
  @Matches(/^\+[1-9]\d{1,14}$/, {
    message: 'Phone number must be in E.164 format (e.g., +919876543210)',
  })
  phone: string;

  @ApiProperty({
    description: 'Password (min 8 chars, includes uppercase, lowercase, number, special char)',
    example: 'Password123!',
  })
  @IsNotEmpty()
  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message:
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
  })
  password: string;

  @ApiProperty({ description: 'Kiosk description', example: 'Main entrance kiosk', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiProperty({ description: 'Country ID', example: '3', required: false })
  @IsOptional()
  // Allow numeric IDs
  @IsString()
  country?: string;

  @ApiProperty({ description: 'State ID', example: '3901', required: false })
  @IsOptional()
  // Allow numeric IDs
  @IsString()
  state?: string;

  @ApiProperty({ description: 'City ID', example: '84', required: false })
  @IsOptional()
  // Allow numeric IDs
  @IsString()
  city?: string;

  @ApiProperty({
    description: 'Address',
    example: '123 Main St, Building A, Floor 1',
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  address?: string;

  @ApiProperty({
    description: 'Project IDs associated with this kiosk',
    type: [String],
    example: ['60d5f03de977a21fe8ec3e93', '60d5f03de977a21fe8ec3e94'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  projects?: string[];
}
