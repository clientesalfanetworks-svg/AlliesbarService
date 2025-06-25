import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import CreateInventoryDto from './dto/createInventory.dto';
import { ReadInventoryDto } from './dto/readInventory.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { EVENT_INVENTORY_CREATE, EVENT_LOW_CREATE } from '../common/event/constants';
import { ActionEventDto, ActionType } from '../common/event/data/actionEvent.dto';
import { ExceptionService } from 'src/common/service/exception.service';
import { LowEventDto } from '../common/event/data/lowEvent.dto';

@Injectable()
export class InventoryService {
    constructor(
        private readonly tenantPrisma: TenantPrismaService,
        private readonly eventEmitter: EventEmitter2,
        private readonly exceptionService: ExceptionService
    ) { }


    /**
     * Crear inventario para cada botella fisica del cliente
     */
    async createInventoryBottle(data: CreateInventoryDto, clientId: number, userId: number): Promise<any> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            // Verify if the bottle exists
            const bottleExists = await tenantDb.bottleClient.findUnique({
                where: { id: data.id_bottle },
            });

            if (!bottleExists) {
                throw new NotFoundException(`Bottle with ID ${data.id_bottle} does not exist`);
            }

            const inventories: any = []; // Array to store created inventories

            for (let i = 0; i < data.quantity; i++) {
                // Generate a unique temporal QRCode and barcode t for each inventory
                const timestamp = Date.now();
                const uniqueId = `${timestamp}-${i}-${Math.random().toString(36).substr(2, 9)}`;
                const tempQRCode = `TEMP-${uniqueId}`;
                const tempBarcode = `${bottleExists.barcode}-${uniqueId}`;

                // Create the inventory record
                const inventory = await tenantDb.inventory.create({
                    data: {
                        id_bottle: data.id_bottle,
                        id_user: userId,
                        id_station: data.id_station,
                        barcode: tempBarcode, // skip unique constraint for now
                        QRCode: tempQRCode, // skip unique constraint for now
                        cost: data.cost || bottleExists.cost,
                        status: ActionType.NEW,
                        sale_price: data.sale_price || bottleExists.retailPrice,
                        remainingML: bottleExists.milliliters,
                        photo: "",
                        reading_type: data.reading_type,
                        lastUseML: 0,
                        current_cost: bottleExists.cost,
                        discharge_date: new Date(),
                        discharge_time: new Date().toISOString().split('T')[1].slice(0, 5), // format HH:mm
                    },
                });

                await tenantDb.inventoryLabel.create({
                    data: {
                        id_inventory: inventory.id,
                        QR: `${inventory.id}`, // Use the inventory ID as the QRCode
                    }
                })


                // Update the inventory with the final QRCode and barcode
                await tenantDb.inventory.update({
                    where: { id: inventory.id },
                    data: {
                        QRCode: `${inventory.id}`,
                        barcode: `${inventory.id}`,
                    },
                });

                const eventData: ActionEventDto = {
                    id_inventory: inventory.id,
                    id_user: userId,
                    id_client: clientId,
                    action_type: ActionType.NEW,
                    id_station: data.id_station,
                    reading_type: data.reading_type,
                    new_ml: bottleExists.milliliters,
                    previous_ml: 0,
                };

                // Emit the event, without waiting for the response
                this.eventEmitter.emit(EVENT_INVENTORY_CREATE, eventData);

                inventories.push(inventory);
            }

            return {
                inventories: inventories
            };


        } catch (error) {
            // Handle unique constraint violations and other errors
            this.exceptionService.handleException(error, 'create', 'inventory');
        }
    }

    /**
     * Update inventory bottle
     */
    async processReadBottle(
        id: number,
        data: ReadInventoryDto,
        clientId: number,
        userId: number
    ): Promise<any> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            const inventoryExists = await tenantDb.inventory.findUnique({
                where: { id },
                include: { bottle: true },
            });

            if (!inventoryExists) {
                throw new NotFoundException(`Inventory with ID ${id} does not exist`);
            }

            if (inventoryExists.status !== ActionType.CHECK_OUT) {
                throw new UnprocessableEntityException(`Inventory with ID ${id} is not eligible for reading`);
            }

            const remainingML = data.levelDetected;
            const lastUseML = inventoryExists.remainingML - remainingML;

            // validate remainingML
            if (lastUseML < 0) {
                throw new UnprocessableEntityException(`Level can not be less than zero or greater than the remaining ML. Remaining ML: ${inventoryExists.remainingML}ml, Detected: ${remainingML}ml`);
            }


            // calculate the cost and profit analysis
            const originalCost = inventoryExists.cost || inventoryExists.bottle.cost; // original cost per bottle

            const originalCapacity = inventoryExists.bottle.milliliters; // full capacity of the bottle in ML

            const totalConsumedML = originalCapacity - remainingML;

            const revenueFromConsumed = (remainingML / originalCapacity) * originalCost;

            // GAIN/LOSS ANALYSIS
            const currentProfit = revenueFromConsumed;

            const status = remainingML === 0 ? ActionType.FINISHED : (totalConsumedML > 0 ? ActionType.CHECK_IN : ActionType.NEW);

            const updatedInventory = await tenantDb.inventory.update({
                where: { id },
                data: {
                    remainingML: remainingML,
                    lastUseML: lastUseML,
                    current_cost: currentProfit,
                    reading_type: data.reading_type,
                    status: status,
                    id_user: userId,
                },
            });

            // Emit the event, without waiting for the response
            const eventData: ActionEventDto = {
                id_inventory: updatedInventory.id,
                id_user: userId,
                id_client: clientId,
                action_type: status,
                id_station: updatedInventory.id_station,
                reading_type: data.reading_type,
                new_ml: remainingML,
                previous_ml: inventoryExists.remainingML,
            };

            this.eventEmitter.emit(EVENT_INVENTORY_CREATE, eventData);

            if(remainingML === 0) {
                // Emit low event if the bottle is finished
                const lowEventData: LowEventDto = {
                    id_inventory: updatedInventory.id,
                    id_user: userId,
                    id_client: clientId,
                };
                this.eventEmitter.emit(EVENT_LOW_CREATE, lowEventData);
            }

            return {
                inventory: updatedInventory,
            };

        } catch (error) {
            // Handle unique constraint violations and other errors
            return this.exceptionService.handleException(error, 'processReadBottle', 'inventory');
        }
    }

    /**
     * Process broken bottle
     */
    async processBrokenBottle(
        id: number,
        data: any,
        clientId: number,
        userId: number
    ): Promise<any> {
    
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            const inventoryExists = await tenantDb.inventory.findUnique({
                where: { id },
                include: { bottle: true },
            });

            if (!inventoryExists) {
                throw new NotFoundException(`Inventory with ID ${id} does not exist`);
            }

            if (inventoryExists.status !== ActionType.CHECK_OUT) {
                throw new UnprocessableEntityException(`Inventory with ID ${id} is not eligible for broken status`);
            }
          
            let photoData = "";
            if (data.photo && data.photo.buffer) {
                // Convertir buffer a base64 o guardar en filesystem
                photoData = `data:${data.photo.mimetype};base64,${data.photo.buffer.toString('base64')}`;
            }


            // Update the inventory as broken
            const updatedInventory = await tenantDb.inventory.update({
                where: { id },
                data: {
                    status: ActionType.BROKEN,
                    reading_type: data.reading_type,
                    id_user: userId,
                    photo: photoData
                },
            });

            // Emit the event, without waiting for the response
            const eventActionData: ActionEventDto = {
                id_inventory: updatedInventory.id,
                id_user: userId,
                id_client: clientId,
                action_type: ActionType.BROKEN,
                id_station: updatedInventory.id_station,
                reading_type: "MANUAL",
                new_ml: 0, // broken bottles have no remaining ML
                previous_ml: inventoryExists.remainingML,
            };

            this.eventEmitter.emit(EVENT_INVENTORY_CREATE, eventActionData);


            // Emit low event 
            const eventLowData: LowEventDto = {
                id_inventory: updatedInventory.id,
                id_user: userId,
                id_client: clientId,
            };


            this.eventEmitter.emit(EVENT_LOW_CREATE, eventLowData);

            return {
                inventory: updatedInventory,
            };

        } catch (error) {
            // Handle unique constraint violations and other errors
            return this.exceptionService.handleException(error, 'processBrokenBottle', 'inventory');
        }
    }

    /**
     * Register give courtesy bottle from inventory
     */
    async processCourtesyBottle(
        id: number,
        clientId: number,
        userId: number
    ): Promise<any> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            const inventoryExists = await tenantDb.inventory.findUnique({
                where: { id },
                include: { bottle: true },
            });

            if (!inventoryExists) {
                throw new NotFoundException(`Inventory with ID ${id} does not exist`);
            }

            if (inventoryExists.status !== ActionType.NEW && inventoryExists.status !== ActionType.CHECK_IN) {
                throw new UnprocessableEntityException(`Inventory with ID ${id} is already processed or not eligible for courtesy`);
            }

         
            // Update the inventory as courtesy
            const updatedInventory = await tenantDb.inventory.update({
                where: { id },
                data: {
                    status: ActionType.COURTESY,
                    reading_type: "MANUAL",
                    id_user: userId,
                    remainingML: 0, // courtesy bottles have no remaining ML
                    lastUseML: inventoryExists.remainingML, // keep the last used ML for record
                },
            });

            // Emit the event, without waiting for the response
            const eventData: ActionEventDto = {
                id_inventory: updatedInventory.id,
                id_user: userId,
                id_client: clientId,
                action_type: ActionType.COURTESY,
                id_station: updatedInventory.id_station,
                reading_type: "MANUAL",
                new_ml: 0, // courtesy bottles have no remaining ML
                previous_ml: inventoryExists.remainingML,
            };

            this.eventEmitter.emit(EVENT_INVENTORY_CREATE, eventData);

            return {
                inventory: updatedInventory,
            };

        } catch (error) {
            // Handle unique constraint violations and other errors
            return this.exceptionService.handleException(error, 'processCourtesyBottle', 'inventory');
        }
    }

    /**
     * Process checkout bottle
     */
    async processCheckoutBottle(
        id: number,
        clientId: number,
        userId: number
    ): Promise<any> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            const inventoryExists = await tenantDb.inventory.findUnique({
                where: { id },
                include: { bottle: true },
            });

            if (!inventoryExists) {
                throw new NotFoundException(`Inventory with ID ${id} does not exist`);
            }

            if (inventoryExists.status !== ActionType.NEW && inventoryExists.status !== ActionType.CHECK_IN) {
                throw new UnprocessableEntityException(`Inventory with ID ${id} is already processed or not eligible for checkout`);
            }

            // Update the inventory as checked out
            const updatedInventory = await tenantDb.inventory.update({
                where: { id },
                data: {
                    status: ActionType.CHECK_OUT,
                    reading_type: "MANUAL",
                    id_user: userId,
                },
            });

            // Emit the event, without waiting for the response
            const eventData: ActionEventDto = {
                id_inventory: updatedInventory.id,
                id_user: userId,
                id_client: clientId,
                action_type: ActionType.CHECK_OUT,
                id_station: updatedInventory.id_station,
                reading_type: "MANUAL",
                new_ml: inventoryExists.remainingML, 
                previous_ml: inventoryExists.remainingML, 
            };

            this.eventEmitter.emit(EVENT_INVENTORY_CREATE, eventData);

            return {
                inventory: updatedInventory,
            };

        } catch (error) {
            // Handle unique constraint violations and other errors
            return this.exceptionService.handleException(error, 'processCheckoutBottle', 'inventory');
        }
    }
}
