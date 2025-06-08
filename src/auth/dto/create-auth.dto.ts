import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class LoginDto {
    @ApiProperty({ example: 'email@email.com' })
    @IsNotEmpty()
    @IsString()
    email: string;

    @ApiProperty({ example: 'securepassword' })
    @IsNotEmpty()
    @IsString()
    password: string;

    @ApiProperty({ example: 1, description: 'ID del cliente para determinar la base de datos' })
    @IsNotEmpty()
    @IsNumber()
    @Type(() => Number)
    clientId: number;
}