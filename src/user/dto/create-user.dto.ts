import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
export enum Status {
    ACTIVE = 'ACTIVE',
    SUSPENDED = 'SUSPENDED',
}
export class CreateUserDto {


    @ApiProperty({ example: 'John' })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ example: 'Doe' })
    @IsNotEmpty()
    @IsString()
    lastName: string;

    @ApiProperty({ example: 'email@email.com' })
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @ApiProperty({ example: 'Cajero' })
    @IsNotEmpty()
    @IsString()
    post: string;

    @ApiProperty({ example: `${Object.values(Status).join(', ')}` })
    @IsNotEmpty()
    @IsEnum(Status, {
        message: `role debe ser uno de los siguientes valores: ${Object.values(Status).join(', ')}`
    })
    @Transform(({ value }) => value.toUpperCase())
    status: Status;

    @ApiProperty({ example: '123456' })
    @IsNotEmpty()
    @IsString()
    employe_number: string;

    @ApiProperty({ example: '+1234567890' })
    @IsNotEmpty()
    @IsString()
    whatsapp: string;

    @ApiProperty({ example: 'BIO-1234567890' })
    @IsOptional()
    @IsString()
    byometric_key?: string;

    @ApiProperty({ example: '123 Main St' })
    @IsOptional()
    @IsString()
    address?: string;

    @ApiProperty({ example: 'O+' })
    @IsOptional()
    @IsString()
    blood_type?: string;

    @ApiProperty({ example: '+0987654321' })
    @IsOptional()
    @IsString()
    emergency_number?: string;

    @ApiProperty({ example: '1' })
    @IsNotEmpty()
    @IsString()
    id_type_user: string;

    @ApiProperty({ example: 'password123' })
    @IsNotEmpty()
    @IsString()
    password: string;

    @ApiProperty({ example: '1' })
    @IsNotEmpty()
    @IsNumber()
    @Transform(({ value }) => Number(value))
    client_id: number;
}