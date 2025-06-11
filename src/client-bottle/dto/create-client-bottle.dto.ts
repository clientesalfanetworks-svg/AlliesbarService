import { CategoryBottle } from "@prisma/client"
import { IsNumber, IsString } from "class-validator"
import { Color, TypeBottle } from "src/bottle/dto/create-bottle.dto"

export class CreateClientBottleDto {

    @IsString()
    name: string
    @IsString()
    type: TypeBottle
    @IsString()
    category: CategoryBottle
    @IsString()
    brand: string
    @IsString()
    color: Color
    @IsNumber()
    milliliters: number
    @IsNumber()
    height: number
    @IsString()
    countryOfOrigin: string
    @IsString()
    manufacture: string
    @IsString()
    barcode: string
    @IsString()
    QRCode: string
    @IsString()
    productionDate: string
    @IsString()
    photo: string
    @IsString()
    cost: string
    @IsString()
    container: string
    @IsString()
    retailPrice: string
    @IsString()
    id_user: string
    @IsNumber()
    global_id: number

}
