import { ApiProperty } from "@nestjs/swagger"
import { Type } from "class-transformer"
import { IsNumber, IsString } from "class-validator"

export class CreateBottleLabelDto {
    @ApiProperty({
        description: 'QR code for the bottle label',
        example: 'allies-bar://bottles/11',
    })
    @IsString()
    QR: string

    @ApiProperty({
        description: 'ID of the bottle associated with the label',
        example: 1,
    })
    @IsNumber()
    @Type(() => Number)
    id_bottle: number
}
