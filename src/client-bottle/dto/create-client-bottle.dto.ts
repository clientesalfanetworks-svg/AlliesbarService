import { ApiProperty } from "@nestjs/swagger"
import { CategoryBottle, Color, TypeBottle } from "@prisma/client"
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Matches } from "class-validator"



export class CreateClientBottleDto {
    @ApiProperty({ example: 'Bottle Name', description: 'Name of the bottle' })
    @IsString()
    name: string

    @ApiProperty({ example: `${Object.values(TypeBottle).join(', ')}`, description: 'Type of the bottle' })
    @IsEnum(TypeBottle, {
        message: `type must be one of the following values: ${Object.values(TypeBottle).join(', ')}`
    })
    type: TypeBottle

    @ApiProperty({ example: `${Object.values(CategoryBottle).join(', ')}`, description: 'Category of the bottle' })
    @IsEnum(CategoryBottle, {
        message: `category must be one of the following values: ${Object.values(CategoryBottle).join(', ')}`
    })
    category: CategoryBottle

    @ApiProperty({ example: 'Brand Name', description: 'Brand of the bottle' })
    @IsString()
    brand: string

    @ApiProperty({ example: `${Object.values(Color).join(', ')}`, description: 'Color of the bottle' })
    @IsEnum(Color, {
        message: `color must be one of the following values: ${Object.values(Color).join(', ')}`
    })
    color: Color

    @ApiProperty({ example: '750', description: 'Volume in milliliters' })
    @IsNumber()
    milliliters: number

    @ApiProperty({ example: '12.5', description: 'Alcohol by volume percentage' })
    @IsNumber()
    height: number

    @ApiProperty({ example: 'France', description: 'Country of origin' })
    @IsString()
    countryOfOrigin: string

    @ApiProperty({ example: '2023-10-01', description: 'Date in YYYY-MM-DD format' })
    @IsString()
    manufacture: string

    @ApiProperty({ example: 'BUI-2383hj', description: 'barcode bottle' })
    @IsString()
    barcode: string

    @ApiProperty({ example: 'https://example.com/qr-code.png', description: 'QR Code URL' })
    @IsString()
    QRCode: string

    @ApiProperty({
        description: 'Fecha de producción en formato YYYY-MM-DD',
        example: '2025-09-03'
    })
    @IsString()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, {
        message: 'productionDate must be a valid date string in YYYY-MM-DD format'
    })
    productionDate: string

    @ApiProperty({ example: 'https://example.com/photo.png', description: 'Photo URL of the bottle' })
    @IsString()
    photo: string

    @ApiProperty({ example: '12.000', description: 'Cost botlle client' })
    @IsString()
    cost: string

    @ApiProperty({ example: 'Container Type', description: 'Type of container' })
    @IsString()
    container: string


    @ApiProperty({ example: '12.500', description: 'Retail price of the bottle' })
    @IsString()
    retailPrice: string

    @IsOptional()
    @IsString()
    id_user: string

    @IsOptional()
    @IsNumber()
    global_id: number

}
