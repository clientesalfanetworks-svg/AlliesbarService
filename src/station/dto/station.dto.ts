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

    @IsNotEmpty()
    @IsString()
    @ApiProperty({
        description: 'Schedule of the station',
        example: 'Monday to Friday, 9 AM to 5 PM',
        type: String
    })
    shedule: string;

    @IsNotEmpty()
    @IsString()
    @ApiProperty({
        description: 'Days of attention for the station',
        example: 'Monday, Tuesday, Wednesday, Thursday, Friday',
        type: String
    })
    @IsValidDays()
    days_attention: string;


    @Optional()
    @ApiHideProperty()
    is_active?: boolean;

}