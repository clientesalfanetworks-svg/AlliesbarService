import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsDateString } from "class-validator";

/**
 * DTO base para acciones de inventario que incluye fecha/hora opcional
 * Esta fecha/hora debe venir del frontend en la zona horaria local del cliente
 */
export class BaseActionInventoryDto {
    @IsOptional()
    @IsDateString()
    @ApiPropertyOptional({
        description: 'Fecha y hora de la acción en la zona horaria del cliente (formato ISO 8601). Si no se envía, se usa la hora del servidor.',
        example: '2026-01-14T15:30:00-05:00',
        type: String
    })
    actionDateTime?: string;
}
