import { Optional } from "@nestjs/common";
import { ApiHideProperty, ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";
import { IsValidDays } from "src/common/decorator/days-validation/days-validation.decorator";


export class CreateStationDto{

    @IsNotEmpty()
    @IsString()
    @ApiProperty({
        description: 'Name of the station',
        example: 'Bar-Alberca-Room service',
        type: String
    })
    type: string;

    @Optional()
    @ApiHideProperty()
    is_active?: boolean;

}