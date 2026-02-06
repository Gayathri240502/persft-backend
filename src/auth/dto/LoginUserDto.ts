import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginUserDto {
    @ApiProperty({ 
        description: 'Username for login', 
        example: 'john.doe' 
    })
    @IsNotEmpty()
    @IsString()
    username: string;

    @ApiProperty({ 
        description: 'User password', 
        example: 'password123',
        writeOnly: true
    })
    @IsNotEmpty()
    @IsString()
    password: string;
}