import { Optional } from "@nestjs/common";
import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString, MinLength } from "class-validator";

export default class CreateCustomerDto {
    @ApiProperty({
        example: 'John Doe',
        description: 'Name of the customer',
    })
    @IsNotEmpty()
    @MinLength(3)
    @IsString()
    name: string;

    @Optional()
    @IsString()
    @ApiProperty({
        example: 'A brief description of the customer',
        required: false,
        default: '',
    })
    description: string;
}