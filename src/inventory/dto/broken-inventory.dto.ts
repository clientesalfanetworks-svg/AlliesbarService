import { BaseActionInventoryDto } from "./base-action-inventory.dto";

/**
 * DTO para marcar una botella como rota
 * Nota: La foto se maneja por separado con @UploadedFile
 */
export default class BrokenInventoryDto extends BaseActionInventoryDto {
    // No requiere campos adicionales, solo hereda actionDateTime
    // La foto se maneja en el controlador con @UploadedFile
}
