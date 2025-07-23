import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import CreateInventoryDto from './dto/createInventory.dto';
import { ReadInventoryDto } from './dto/readInventory.dto';
import { ExceptionService } from 'src/common/service/exception.service';
import { LowsService } from 'src/lows/lows.service';
import { InventoryActionService } from 'src/inventory-action/inventory-action.service';
import { ActionType, CreateInventoryActionDto } from 'src/inventory-action/dto/create-action.dto';
import { CreateLowDto } from 'src/lows/dto/create-low.dto';
import { InventoryLabelService } from 'src/inventory-label/inventory-label.service';
import { CreateInventoryLabelDto } from 'src/inventory-label/dto/create-inventory-label.dto';
import { CounterService } from 'src/counter/counter.service';
import { UpdateCounterDto } from 'src/counter/dto/update-counter.dto';
import { CounterOperation } from 'src/counter/enum/operation';
import { QrcodeService } from 'src/common/service/qrcode.service';
import { ImagesService } from 'src/images/images.service';

@Injectable()
export class InventoryService {
    constructor(
        private readonly tenantPrisma: TenantPrismaService,
        private readonly exceptionService: ExceptionService,
        private readonly lowService: LowsService,
        private readonly inventoryActionService: InventoryActionService,
        private readonly inventoryLabelService: InventoryLabelService,
        private readonly counterService: CounterService,
        private readonly qrCodeService: QrcodeService,
        private readonly imageService: ImagesService
    ) { }


    /**
     * Crear inventario para cada botella fisica del cliente
     */
    async createInventoryBottle(data: CreateInventoryDto, clientId: number, userId: number): Promise<any> {
        try {
            const { id_bottle, reading_type, id_station, sale_price } = data;

            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            // Verify if the bottle exists
            const bottleExists = await tenantDb.bottleClient.findUnique({
                where: { id: id_bottle },
            });

            const stationExists = await tenantDb.typeStation.findUnique({
                where: { id: id_station },
            });

            if (!stationExists) {
                throw new NotFoundException(`Station with ID ${id_station} does not exist`);
            }

            if (!bottleExists) {
                throw new NotFoundException(`Bottle with ID ${id_bottle} does not exist`);
            }

            const inventories: any = []; // Array to store created inventories

            for (let i = 0; i < data.quantity; i++) {
                // Generate a unique temporal QRCode and barcode t for each inventory
                const timestamp = Date.now();
                const uniqueId = `${timestamp}-${i}-${Math.random().toString(36).substr(2, 9)}`;
                const tempQRCode = `TEMP-${uniqueId}`;
                const tempBarcode = `${bottleExists.barcode}-${uniqueId}`;

                // Create the inventory record
                let inventory = await tenantDb.inventory.create({
                    data: {
                        id_bottle,
                        id_user: userId,
                        id_station,
                        barcode: tempBarcode, // skip unique constraint for now
                        QRCode: tempQRCode, // skip unique constraint for now
                        cost: data.cost || bottleExists.cost,
                        status: ActionType.NEW,
                        sale_price: sale_price || bottleExists.retailPrice,
                        remainingML: bottleExists.milliliters,
                        photo: "",
                        reading_type,
                        lastUseML: 0,
                        current_cost: bottleExists.cost,
                        discharge_date: new Date(),
                        discharge_time: new Date().toISOString().split('T')[1].slice(0, 5), // format HH:mm
                    },
                });

                // Update the inventory with the final QRCode and barcode
                await tenantDb.inventory.update({
                    where: { id: inventory.id },
                    data: {
                        QRCode: `${inventory.id}`,
                        barcode: `${inventory.id}`,
                    },
                });

                const actionData: CreateInventoryActionDto = {
                    id_inventory: inventory.id,
                    id_user: userId,
                    id_client: clientId,
                    action_type: ActionType.NEW,
                    id_station,
                    reading_type,
                    new_ml: bottleExists.milliliters,
                    previous_ml: 0,
                };

                // create inventory action
                this.inventoryActionService.createInventoryAction(actionData);

                const labelData: CreateInventoryLabelDto = {
                    id_inventory: inventory.id,
                }

                // create a inventory label with id_inventory
                this.inventoryLabelService.createInventoryLabel(labelData, clientId);

                const countData: UpdateCounterDto = {
                    id_bottle,
                    id_client: clientId,
                    quantity_bottles: 1, // increment by 1
                    operation: CounterOperation.INCREMENT
                };

                // Emit the event to update the counter, without waiting for the response
                this.counterService.updateCounter(countData);

                // const qrCode = await this.qrCodeService.generateInventoryQR(inventory.id, data.id_bottle);

                // inventory.QRCode = qrCode;

                inventories.push(inventory);
            }

            return {
                inventories: inventories
            };


        } catch (error) {
           console.error(`Error al crear inventario de botella: ${error}`);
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

            // create inventory action event, without waiting for the response
            const actionData: CreateInventoryActionDto = {
                id_inventory: updatedInventory.id,
                id_user: userId,
                id_client: clientId,
                action_type: status,
                id_station: updatedInventory.id_station,
                reading_type: data.reading_type,
                new_ml: remainingML,
                previous_ml: inventoryExists.remainingML,
            };

            this.inventoryActionService.createInventoryAction(actionData);

            if (remainingML === 0) {
                // Create a low event if the bottle is finished
                const lowData: CreateLowDto = {
                    id_inventory: updatedInventory.id,
                    id_user: userId,
                    id_client: clientId,
                };
                this.lowService.createLow(lowData);

                const counterData: UpdateCounterDto = {
                    id_bottle: updatedInventory.id_bottle,
                    id_client: clientId,
                    quantity_bottles: 1, // decrement by 1
                    operation: CounterOperation.DECREMENT
                }

                this.counterService.updateCounter(counterData);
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


            const imageResult = await this.imageService.handleUpload(data, id, "broken", clientId)


            // Update the inventory as broken
            const updatedInventory = await tenantDb.inventory.update({
                where: { id },
                data: {
                    status: ActionType.BROKEN,
                    reading_type: data.reading_type,
                    id_user: userId,
                    photo: imageResult.url, // save the image filename
                },
            });

            // Emit the event, without waiting for the response
            const actionData: CreateInventoryActionDto = {
                id_inventory: updatedInventory.id,
                id_user: userId,
                id_client: clientId,
                action_type: ActionType.BROKEN,
                id_station: updatedInventory.id_station,
                reading_type: "MANUAL",
                new_ml: 0, // broken bottles have no remaining ML
                previous_ml: inventoryExists.remainingML,
            };

            this.inventoryActionService.createInventoryAction(actionData);


            // create a low event if the bottle is broken
            const lowData: CreateLowDto = {
                id_inventory: updatedInventory.id,
                id_user: userId,
                id_client: clientId,
            };

            this.lowService.createLow(lowData);


            const counterData: UpdateCounterDto = {
                id_bottle: inventoryExists.id_bottle,
                id_client: clientId,
                quantity_bottles: 1, // decrement by 1
                operation: CounterOperation.DECREMENT
            };

            // Emit the event to update the counter, without waiting for the response
            this.counterService.updateCounter(counterData);

            const { photo, ...dataToReturn } = updatedInventory;

            return {
                inventory: dataToReturn,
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

            if (inventoryExists.status !== ActionType.NEW) {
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
            const actionData: CreateInventoryActionDto = {
                id_inventory: updatedInventory.id,
                id_user: userId,
                id_client: clientId,
                action_type: ActionType.COURTESY,
                id_station: updatedInventory.id_station,
                reading_type: "MANUAL",
                new_ml: 0, // courtesy bottles have no remaining ML
                previous_ml: inventoryExists.remainingML,
            };

            this.inventoryActionService.createInventoryAction(actionData);

            const counterData: UpdateCounterDto = {
                id_bottle: inventoryExists.id_bottle,
                id_client: clientId,
                quantity_bottles: 1, // decrement by 1
                operation: CounterOperation.DECREMENT
            };

            // Emit the event to update the counter, without waiting for the response
            this.counterService.updateCounter(counterData);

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
            const actionData: CreateInventoryActionDto = {
                id_inventory: updatedInventory.id,
                id_user: userId,
                id_client: clientId,
                action_type: ActionType.CHECK_OUT,
                id_station: updatedInventory.id_station,
                reading_type: "MANUAL",
                new_ml: inventoryExists.remainingML,
                previous_ml: inventoryExists.remainingML,
            };

            this.inventoryActionService.createInventoryAction(actionData);

            return {
                inventory: updatedInventory,
            };

        } catch (error) {
            // Handle unique constraint violations and other errors
            return this.exceptionService.handleException(error, 'processCheckoutBottle', 'inventory');
        }
    }

    /**
     * Get existing bottle by ID
     */
    async getExistingBottleById(
        id: number,
        clientId: number
    ): Promise<any> {
        try {
            const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

            const bottle = await tenantDb.bottleClient.findUnique({
                where: { id: id },
            });

            if (!bottle) {
                throw new NotFoundException(`Bottle with ID ${id} does not exist`);
            }

            const existings = await tenantDb.inventory.findMany({
                where: { id_bottle: id },
                include: { bottle: true },
            });

            const existingsWithQR = await Promise.all(existings.map(async (inventory) => {
                const qrCodeUrl = await this.qrCodeService.generateQRAsDataURL(`allies-bar://inventory/${inventory.id}`);
                return {
                    ...inventory,
                    QRCode: qrCodeUrl,
                };
            }));

            return {
                data: existings
            };

        } catch (error) {
            // Handle unique constraint violations and other errors
            return this.exceptionService.handleException(error, 'getExistingBottleById', 'inventory');
        }
    }
}
