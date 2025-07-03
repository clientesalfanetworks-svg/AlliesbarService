import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsNotEmpty, IsNumber,  IsString, Min } from "class-validator";
import ReadingType from "../core/readingType.enum";

export class ReadInventoryDto {
    
    @IsNotEmpty()
    @IsString()
    @IsEnum(ReadingType)
    @ApiProperty({
        description: 'Type of reading for the inventory',
        example: 'MANUAL',
        type: String
    })
    reading_type: string;

    @IsNumber()
    @Min(0, {
        message: 'id_bottle must be a positive number or zero'
    })
    @IsNotEmpty()
    @ApiProperty({
        description: 'Level detecte by the reading',
        example: 50,
        type: Number
    })
    levelDetected: number;


    
}