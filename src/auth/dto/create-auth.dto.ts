import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class LoginDto {
    @ApiProperty({ example: 'email@email.com' })
    @IsNotEmpty()
    @IsString()
    email: string;

    @ApiProperty({ example: 'securepassword' })
    @IsNotEmpty()
    @IsString()
    password: string;
}

export class LoginSuperDto {
    @ApiProperty({ example: 'admin@example.com' })
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @ApiProperty({ example: 'password123' })
    @IsNotEmpty()
    @IsString()
    password: string;
}