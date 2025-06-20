import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsBoolean, IsUrl, IsEnum, IsDateString } from 'class-validator';
import { join } from 'path';
export enum TypeBottle {
    DARK_BEER = 'DARK_BEER',
    RED_WINE = 'RED_WINE',
    TAMARIND_VODKA = 'TAMARIND_VODKA',
}

export enum CategoryBottle {
    WHISKEY = 'WHISKEY',
    TEQUILA = 'TEQUILA',
    VODKA = 'VODKA',
}

export enum Color {
    BLACK = 'BLACK',
    WHITHE = 'WHITHE',
}

export class CreateBottleDto {
    @ApiProperty({ example: 'Tequila Sunrise' })
    @IsString()
    name: string;

    @ApiProperty({ example: `${Object.values(TypeBottle).join(', ')}` })
    @IsString()
    @IsEnum(TypeBottle, {
        message: `type debe ser uno de los siguientes valores: ${Object.values(TypeBottle).join(', ')}`
    })
    type: TypeBottle;

    @ApiProperty({ example: `${Object.values(CategoryBottle).join(', ')}` })
    @IsEnum(CategoryBottle, {
        message: `category debe ser uno de los siguientes valores: ${Object.values(CategoryBottle).join(', ')}`
    })
    @IsString()
    category: CategoryBottle;

    @ApiProperty({ example: 'Sunrise' })
    @IsString()
    brand: string;

    @ApiProperty({ example: `${Object.values(Color).join(', ')}` })
    @IsEnum(Color, {
        message: `color debe ser uno de los siguientes valores: ${Object.values(Color).join(', ')}`
    })
    @IsString()
    color: Color;

    @ApiProperty({ example: 750 })
    @IsNumber()
    milliliters: number;

    @ApiProperty({ example: 30 })
    @IsNumber()
    height: number;

    @ApiProperty({ example: 'Mexico' })
    @IsString()
    countryOfOrigin: string;

    @ApiProperty({ example: 'Mexico' })
    @IsString()
    manufacture: string;

    @ApiProperty({ example: '1234567890123' })
    @IsString()
    barcode: string;


    @ApiProperty({ example: 'https://example.com/qrcode.png' })
    @IsString()
    QRCode: string;

    @ApiProperty({ example: '2023-10-01', description: 'Date in YYYY-MM-DD format' })
    @IsDateString({ strict: true }, { message: 'productionDate must be a valid date string in YYYY-MM-DD format' })
    @IsOptional()
    productionDate: Date;
    
    @ApiProperty({ example: 'https://example.com/photo.png' })
    @IsUrl()
    photo: string;

    @ApiProperty({ example: 1000 })
    @IsNumber()
    cost: number;

    @ApiProperty({ example: 'Bottle' })
    @IsString()
    container: string;

    @ApiProperty({ example: 1500 })
    @IsNumber()
    retailPrice: number;


    @IsNumber()
    @IsOptional()
    id_super: number;
}