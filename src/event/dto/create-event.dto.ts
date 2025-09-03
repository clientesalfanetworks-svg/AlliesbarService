import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
    IsEnum,
    IsInt,
    IsNotEmpty,
    IsString,
    IsDateString,
    Min,
    IsNumber,
    IsOptional,
    Matches,
} from 'class-validator';

export enum StatusEvent {
    OPEN = 'OPEN',
    CLOSED = 'CLOSED',
}

export class CreateEventDto {
    @ApiProperty({ description: 'Event type', example: 'TASTING' })
    @IsString()
    @IsNotEmpty()
    type: string;

    @ApiProperty({ description: 'Number of people', example: 10 })
    @IsInt()
    @Min(0)
    number_people: number;

    @ApiProperty({ description: 'Event location', example: 'Main Hall' })
    @IsString()
    @IsNotEmpty()
    location: string;

    @ApiProperty({ example: '2021-09-01' })
    @IsString()
    @Matches(/^\d{4}-\d{2}-\d{2}$/, {
        message: 'dateStart debe tener formato YYYY-MM-DD',
    })
    date: string;

    @ApiProperty({ description: 'Event time (HH:MM or any string representation)', example: '19:30' })
    @IsString()
    @IsNotEmpty()
    time: string;

    @ApiProperty({ description: 'Event status', enum: StatusEvent, example: StatusEvent.OPEN })
    @IsEnum(StatusEvent)
    status: StatusEvent;

    @ApiHideProperty()
    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    id_user: number;
}