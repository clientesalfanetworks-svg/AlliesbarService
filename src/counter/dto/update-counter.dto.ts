import { CounterOperation } from "../enum/operation";

export class UpdateCounterDto {
    id_bottle: number;
    id_client: number;
    quantity_bottles: number;
    operation: CounterOperation;
}

