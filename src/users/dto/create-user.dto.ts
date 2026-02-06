import { ArrayMinSize, IsArray, IsBoolean, IsEmail, IsNotEmpty, IsPhoneNumber, IsString, Matches } from "class-validator";
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {

    @ApiProperty({ description: 'User\'s first name', example: 'John' })
    @IsString()
    firstName: string;

    @ApiProperty({ description: 'User\'s last name', example: 'Doe' })
    @IsString()
    lastName: string;

    @ApiProperty({ description: 'Username for login', example: 'john.doe' })
    @IsString()
    username: string;

    @ApiProperty({ description: 'User\'s email address', example: 'john.doe@example.com' })
    @IsEmail()
    email: string

    @ApiProperty({ description: 'User\'s phone number (India format)', example: '+919876543210' })
    @IsPhoneNumber("IN")
    phone: string;

    @ApiProperty({ description: 'Whether the user account is enabled', example: true })
    @IsBoolean()
    enabled: boolean;

    @ApiProperty({
        description: 'User roles array (valid: admin, user, customer, kiosk, merchant, shop, project_manager, designer, finance, support, vendor)',
        example: ['user', 'admin', 'project_manager', 'designer'],
        type: [String]
    })
    @IsArray()
    @ArrayMinSize(1)
    @IsString({ each: true })
    role: string[];

    @ApiProperty({
        description: 'User password (min 8 characters with at least 1 lowercase, 1 uppercase, 1 number, and 1 special character)',
        example: 'Password@123',
        writeOnly: true
    })
    @IsNotEmpty()
    @IsString()
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
        message: 'Password must be minimum 8 characters, with at least 1 lowercase letter, 1 uppercase letter, 1 number, and 1 special character'
    })
    password: string;
}