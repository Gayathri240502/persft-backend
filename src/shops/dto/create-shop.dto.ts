import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsMongoId, IsNotEmpty, IsOptional, IsPhoneNumber, IsString, Matches } from 'class-validator';

export class CreateShopDto {
  @ApiProperty({ description: 'Shop\'s first name', example: 'John' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ description: 'Shop\'s last name', example: 'Doe' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ description: 'Username for login', example: 'johns.shop' })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty({ description: 'Shop\'s email address', example: 'john@shopname.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ description: 'Shop\'s phone number (India format)', example: '+919876543210' })
  @IsPhoneNumber('IN')
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ 
    description: 'Password (min 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 symbol)', 
    example: 'Shop@123'
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
    message: 'Password must be at least 8 characters long and include at least one uppercase letter, one lowercase letter, one number, and one special character'
  })
  password: string;

  @ApiPropertyOptional({ description: 'Shop owner name', example: 'Jane Smith' })
  @IsString()
  @IsOptional()
  ownerName?: string;

  @ApiPropertyOptional({
    description: 'Country ID (can be MongoDB ID or numeric ID)',
    example: '3',
    type: String
  })
  @IsString()
  @IsOptional()
  country?: string;

  @ApiPropertyOptional({
    description: 'State ID (can be MongoDB ID or numeric ID)',
    example: '3901',
    type: String
  })
  @IsString()
  @IsOptional()
  state?: string;

  @ApiPropertyOptional({
    description: 'City ID (can be MongoDB ID or numeric ID)',
    example: '84',
    type: String
  })
  @IsString()
  @IsOptional()
  city?: string;

  @ApiPropertyOptional({ description: 'Shop address', example: '123 Shop Street, Mumbai' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional({
    description: 'Category ID',
    example: '60d5f03de977a21fe8ec3e94',
    type: String
  })
  @IsMongoId()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({
    description: 'SubCategory ID',
    example: '60d5f03de977a21fe8ec3e95',
    type: String
  })
  @IsMongoId()
  @IsOptional()
  subCategory?: string;
}
