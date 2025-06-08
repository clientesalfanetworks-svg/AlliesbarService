import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CreateSuperUserDto {
    @ApiProperty({ example: 'Admin Name' })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ example: 'username_admin' })
    @IsNotEmpty()
    @IsString()
    username: string;

    @ApiProperty({ example: 'admin@example.com' })
    @IsNotEmpty()
    @IsEmail()
    email_personal: string;

    @ApiProperty({ example: 'StrongPassword123!' })
    @IsNotEmpty()
    @IsString()
    @MinLength(8)
    password: string;

    @ApiProperty({ example: '1234567890' })
    @IsString()
    @IsNotEmpty()
    code_country: string

    @ApiProperty({ example: '1234567890' })
    @IsString()
    @IsNotEmpty()
    whatsapp_personal: string

    @ApiProperty({ example: 'BU-ak38383jaaja' })
    @IsString()
    @IsNotEmpty()
    byometric_key: string;        
  
    @ApiProperty({ example: '1234567890' })
    @IsString()
    @IsNotEmpty()
    whatsapp_attention_client: string;
    
    @ApiProperty({ example: '1234567890' })
    @IsString()
    @IsNotEmpty()
    email_contact: string;
}