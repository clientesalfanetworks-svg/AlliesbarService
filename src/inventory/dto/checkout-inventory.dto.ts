import { ApiProperty } from "@nestjs/swagger";
import { IsNumber, IsPositive } from "class-validator";
import { BaseActionInventoryDto } from "./base-action-inventory.dto";

export default class CheckoutInventoryDto extends BaseActionInventoryDto {
    @IsNumber()
    @IsPositive()
    @ApiProperty({
        description: 'ID of the station',
        example: 1,
        type: Number
    })
    stationId: number;
}