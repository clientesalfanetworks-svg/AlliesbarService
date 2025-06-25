export class CreateCounterEventDto {
    id_bottle: number;
    id_client: number;
}

export class UpdateCounterEventDto {
    id_bottle: number;
    id_client: number;
    number_bottles: number;
    status: string; // "EMPTY", "LOW", "FULL"
}