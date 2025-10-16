import { ApiProperty } from "@nestjs/swagger";
import { IsString } from "class-validator";

export class CreateChatBotDto {
    @ApiProperty({ example: 'Which bottle do I have the most units in stock?' })
    @IsString()
    question: string;
}
