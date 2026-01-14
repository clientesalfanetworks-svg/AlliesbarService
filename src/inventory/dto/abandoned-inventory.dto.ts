import { BaseActionInventoryDto } from "./base-action-inventory.dto";

/**
 * DTO para marcar una botella como abandonada
 */
export default class AbandonedInventoryDto extends BaseActionInventoryDto {
    // No requiere campos adicionales, solo hereda actionDateTime
}
