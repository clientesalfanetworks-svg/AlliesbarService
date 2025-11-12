import { ApiProperty } from '@nestjs/swagger';
import { Status } from '@prisma/client';
import { IsNotEmpty, IsEmail, IsString, IsOptional, IsDateString } from 'class-validator';

export class CreateClientDto {

    @ApiProperty({ example: 'My Company' })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ example: 'email@email.com' })
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @ApiProperty({ example: '1234567890' })
    @IsNotEmpty()
    @IsString()
    country_code: string;

    @ApiProperty({ example: '1234567890' })
    @IsNotEmpty()
    @IsString()
    whatsapp: string;

    @ApiProperty({ example: '123 Main St' })
    @IsNotEmpty()
    @IsString()
    address: string;

    @ApiProperty({ example: 'https://example.com/logo.png' })
    @IsOptional()
    @IsString()
    logo?: string;

    @ApiProperty({ example: 'mycompany' })
    @IsOptional()
    @IsString()
    username: string;

    @ApiProperty({ example: 'New York' })
    @IsNotEmpty()
    @IsString()
    city: string;

    @ApiProperty({ example: '2025-05-05' })
    @IsNotEmpty()
    @IsDateString()
    validity_date: string;

    @ApiProperty({ example: '23:59:59' })
    @IsOptional()
    @IsString()
    validity_time?: string;

    @ApiProperty({ example: 'Credit Card' })
    @IsNotEmpty()
    @IsString()
    method_payment: string;

    @ApiProperty({ example: '2024-12-31' })
    @IsNotEmpty()
    @IsDateString()
    date_payment: string;

    @ApiProperty({ example: `${Object.values(Status).join(' | ')}` })
    @IsOptional()
    statusClient?: Status;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    stripe_customer_id?: string;

    @ApiProperty({ required: false })
    @IsOptional()
    @IsString()
    stripe_subscription_id?: string;
}