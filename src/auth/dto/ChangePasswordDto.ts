import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength, Matches, IsOptional } from 'class-validator';

export class ChangePasswordDto {
  @ApiProperty({
    description: 'User ID whose password needs to be changed. If not provided, changes current user password.',
    required: false,
    example: '123e4567-e89b-12d3-a456-426614174000'
  })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({
    description: 'New password for the user',
    example: 'NewSecure123!',
    minLength: 8
  })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @Matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    {
      message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    }
  )
  newPassword: string;

  @ApiProperty({
    description: 'Current password (required when changing own password)',
    required: false,
    example: 'CurrentPassword123!'
  })
  @IsOptional()
  @IsString()
  currentPassword?: string;
}
