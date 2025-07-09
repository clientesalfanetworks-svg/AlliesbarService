import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsNumber, IsString } from "class-validator";

export class CreateClientLabelBottleDto {
    @ApiProperty({example: '20'})
    @IsString()
    QR: string;

    @ApiProperty({example: '2'})
    @IsNumber()
    @Type(() => Number) 
    id_bottle: number;

}
