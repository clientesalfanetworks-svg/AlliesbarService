import { ApiProperty } from "@nestjs/swagger"
import { StatusNotification } from "@prisma/client"
import { IsEnum, IsString } from "class-validator"

export class CreateNotificationClientDto {
    @ApiProperty({ example: 'Nueva botella agregada' })
    @IsString()
    message: string

    @ApiProperty({ example: '2025-01-01T12:00:00Z' })
    @IsString()
    createdAt: string

    @ApiProperty({ example: `${Object.values(StatusNotification).join(', ')}` })
    @IsEnum(StatusNotification)
    status: StatusNotification
}
