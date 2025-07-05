import { ApiHideProperty, ApiProperty } from "@nestjs/swagger"
import { Type } from "class-transformer"
import { IsNumber, IsOptional, IsString } from "class-validator"

export class CreateWebAuthnCredentialDto {
    @ApiHideProperty()
    @IsNumber()
    @Type(() => Number)
    @IsOptional()
    id_user: number

    @ApiProperty({ example: 'publicKeyString' })
    @IsString()
    publicKey: string

    @ApiProperty({ example: 0 })
    @IsNumber()
    @Type(() => Number)
    counter: number

    @ApiProperty({ example: 'authenticatorTypeString' })
    @IsString()
    authenticatorType: string

    @ApiProperty({ example: 'My Device' })
    @IsString()
    @IsOptional()
    deviceName?: string

    @ApiProperty({ example: '2023-10-01T12:00:00Z' })
    @IsString()
    @Type(() => String)
    @IsOptional()
    lastUsedAt?:string
}
