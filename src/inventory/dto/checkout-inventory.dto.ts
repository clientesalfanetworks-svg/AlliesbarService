import { ApiProperty } from "@nestjs/swagger";
import {  IsNumber, IsPositive, Min } from "class-validator";

export default class CheckoutInventoryDto {
    @IsNumber()
    @IsPositive()
    @ApiProperty({
        description: 'ID of the station',
        example: 1,
        type: Number
    })
    stationId: number;
}