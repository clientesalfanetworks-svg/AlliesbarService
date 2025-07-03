import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsPositive } from "class-validator";
import ReadingType from "../core/readingType.enum";
import { ApiProperty } from "@nestjs/swagger";

export default class CreateInventoryDto {
    @IsNumber()
    @IsPositive()
    @ApiProperty({
        description: 'ID of the bottle',
        example: 1,
        type: Number
    })
    id_bottle: number;

    @IsEnum(ReadingType)    
    @IsNotEmpty()
    @ApiProperty({
        description: 'Type of reading for the inventory',
        enum: ReadingType,
        example: `${ReadingType.MANUAL}, ${ReadingType.AUTOMATIC}`,
        type: String
    })
    reading_type: ReadingType;



    @IsNumber()
    @IsPositive()
    @ApiProperty({
        description: 'ID of the user',
        example: 1,
        type: Number
    })
    id_station: number;
    
    @IsNumber()
    @IsPositive()
    @ApiProperty({
        description: 'Quantity of the bottle',
        example: 10,
        type: Number
    })
    quantity: number;

    @IsNumber()
    @IsPositive()
    @IsOptional()
    @ApiProperty({
        description: 'Cost of the bottle',
        example: 100,
        type: Number
    })
    sale_price?: number;

    @IsNumber()
    @IsPositive()
    @IsOptional()
    @ApiProperty({
        description: 'Cost of the bottle',
        example: 50,
        type: Number
    })
    cost?: number;
}