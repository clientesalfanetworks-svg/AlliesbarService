export class CreateInventoryActionDto{
    id_client: number;
    id_inventory: number;
    id_user: number;
    action_type: ActionType;
    id_station: number;
    reading_type: string;
    new_ml: number;
    previous_ml: number;
    actionDateTime?: string; // Fecha y hora de la acción del cliente
}



export enum ActionType {
    NEW = 'NEW',
    CHECK_OUT = 'CHECK_OUT',
    CHECK_IN = 'CHECK_IN',
    BROKEN = 'BROKEN',
    COURTESY = 'COURTESY',
    FINISHED = 'FINISHED',
    ABANDONED = 'ABANDONED',
}    