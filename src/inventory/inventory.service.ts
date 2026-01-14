import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import CreateInventoryDto from './dto/createInventory.dto';
import { ReadInventoryDto } from './dto/readInventory.dto';
import { ExceptionService } from 'src/common/service/exception.service';
import { LowsService } from 'src/lows/lows.service';
import { InventoryActionService } from 'src/inventory-action/inventory-action.service';
import {
  ActionType,
  CreateInventoryActionDto,
} from 'src/inventory-action/dto/create-action.dto';
import { CreateLowDto } from 'src/lows/dto/create-low.dto';
import { InventoryLabelService } from 'src/inventory-label/inventory-label.service';
import { CreateInventoryLabelDto } from 'src/inventory-label/dto/create-inventory-label.dto';
import { CounterService } from 'src/counter/counter.service';
import { UpdateCounterDto } from 'src/counter/dto/update-counter.dto';
import { CounterOperation } from 'src/counter/enum/operation';
import { ImagesService } from 'src/images/images.service';
import RestoreInventoryDto from './dto/restore-inventory.dto';
import { CheckoutBottleService } from './service/checkout-bottle.service';

@Injectable()
export class InventoryService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private readonly exceptionService: ExceptionService,
    private readonly lowService: LowsService,
    private readonly inventoryActionService: InventoryActionService,
    private readonly inventoryLabelService: InventoryLabelService,
    private readonly counterService: CounterService,
    private readonly imageService: ImagesService,
    private readonly checkoutBottleService: CheckoutBottleService,
  ) { }

  /**
   * Crear inventario para cada botella fisica del cliente
   */
  async createInventoryBottle(
    data: CreateInventoryDto,
    clientId: number,
    userId: number,
  ): Promise<any> {
    try {
      const { id_bottle, reading_type, id_station, sale_price, id_supplier, invoice_number, cost } = data;

      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      // Verify if the bottle exists
      const bottleExists = await tenantDb.bottleClient.findUnique({
        where: { id: id_bottle },
      });

      const stationExists = await tenantDb.typeStation.findUnique({
        where: { id: id_station },
      });

      const supplierExists = await tenantDb.suppliers.findUnique({
        where: { id: id_supplier },
      });

      if (id_supplier && !supplierExists) {
        throw new NotFoundException(
          `Supplier with ID ${id_supplier} does not exist`,
        );
      }

      if (!stationExists) {
        throw new NotFoundException(
          `Station with ID ${id_station} does not exist`,
        );
      }

      if (!bottleExists) {
        throw new NotFoundException(
          `Bottle with ID ${id_bottle} does not exist`,
        );
      }

      const inventories: any = []; // Array to store created inventories

      for (let i = 0; i < data.quantity; i++) {
        // Generate a unique temporal QRCode and barcode t for each inventory
        const timestamp = Date.now();
        const uniqueId = `${timestamp}-${i}-${Math.random().toString(36).substr(2, 9)}`;
        const tempQRCode = `TEMP-${uniqueId}`;

        // Create the inventory record
        let inventory = await tenantDb.inventory.create({
          data: {
            id_bottle,
            id_user: userId,
            id_station,
            barcode: String(bottleExists.barcode), // skip unique constraint for now
            QRCode: tempQRCode, // skip unique constraint for now
            cost: cost ?? 0, // provide default value of 0 when cost is null
            status: ActionType.NEW,
            sale_price: sale_price ?? bottleExists.retailPrice ?? 0,
            remainingML: bottleExists.milliliters ?? 0,
            photo: '',
            reading_type,
            lastUseML: 0,
            current_cost: bottleExists.cost ?? 0,
            discharge_date: new Date(),
            id_supplier,
            invoice_number,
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
          new_ml: bottleExists.milliliters ?? 0,
          previous_ml: 0,
        };

        // create inventory action
        this.inventoryActionService.createInventoryAction(actionData);

        const labelData: CreateInventoryLabelDto = {
          id_inventory: inventory.id,
        };

        // create a inventory label with id_inventory
        this.inventoryLabelService.createInventoryLabel(labelData, clientId);

        const countData: UpdateCounterDto = {
          id_bottle,
          id_client: clientId,
          quantity_bottles: 1, // increment by 1
          operation: CounterOperation.INCREMENT,
        };

        // Emit the event to update the counter, without waiting for the response
        this.counterService.updateCounter(countData);

        // const qrCode = await this.qrCodeService.generateInventoryQR(inventory.id, data.id_bottle);

        // inventory.QRCode = qrCode;

        inventories.push(inventory);
      }

      const settingDb = await tenantDb.bottleConfigStation.findFirst({
        where: {
          id_bottle_client: id_bottle,
          id_type_station: id_station,
        },
      });

      if (!settingDb) {
        await tenantDb.bottleConfigStation.create({
          data: {
            id_bottle_client: id_bottle,
            id_type_station: id_station,
          },
        });
      }

      return {
        inventories: inventories,
      };
    } catch (error) {
      console.error(`Error al crear inventario de botella: ${error}`);
      // si no esta la llave foreana 
      if (error.code === 'P2003') {
        const foreignKey = error.meta.field_name;
        let message = 'Invalid foreign key reference';

        if (foreignKey === 'inventory_id_bottle_fkey') {
          message = 'The specified bottle does not exist.';
        } else if (foreignKey === 'inventory_id_station_fkey') {
          message = 'The specified station does not exist.';
        } else if (foreignKey === 'id_supplier') {
          message = 'The specified supplier does not exist.';
        }

        throw new UnprocessableEntityException(message);
      }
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
    userId: number,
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
        throw new UnprocessableEntityException(
          `Inventory with ID ${id} is not eligible for reading`,
        );
      }

      const remainingML = data.levelDetected;
      const lastUseML = inventoryExists.remainingML - remainingML;

      // validate remainingML
      if (lastUseML < 0) {
        throw new UnprocessableEntityException(
          `Level can not be less than zero or greater than the remaining ML. Remaining ML: ${inventoryExists.remainingML}ml, Detected: ${remainingML}ml`,
        );
      }

      // calculate the cost and profit analysis
      const originalCost = inventoryExists.cost ?? inventoryExists.bottle.cost; // original cost per bottle

      const originalCapacity = inventoryExists.bottle.milliliters ?? 0; // full capacity of the bottle in ML with default value

      const totalConsumedML = originalCapacity - remainingML;

      const revenueFromConsumed =
        (remainingML / originalCapacity) * originalCost;

      // GAIN/LOSS ANALYSIS
      const currentProfit = revenueFromConsumed;

      const status =
        remainingML === 0
          ? ActionType.FINISHED
          : totalConsumedML > 0
            ? ActionType.CHECK_IN
            : ActionType.NEW;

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
          operation: CounterOperation.DECREMENT,
        };

        this.counterService.updateCounter(counterData);
      }

      await this.checkoutBottleService.checkAndNotifyLowStock(
        inventoryExists.id_bottle,
        inventoryExists.id_station,
        clientId,
        ActionType.CHECK_IN,
      );

      return {
        inventory: updatedInventory,
      };
    } catch (error) {
      // Handle unique constraint violations and other errors
      return this.exceptionService.handleException(
        error,
        'processReadBottle',
        'inventory',
      );
    }
  }

  /**
   * Process broken bottle
   */
  async processBrokenBottle(
    id: number,
    data: {
      photo: Express.Multer.File;
      actionDateTime?: string;
    },
    clientId: number,
    userId: number,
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
        throw new UnprocessableEntityException(
          `Inventory with ID ${id} is not eligible for broken status`,
        );
      }

      const imageResult = await this.imageService.handleUpload(
        data.photo,
        id,
        'broken',
        clientId,
      );

      // Preparar datos de actualización
      const updateData: any = {
        status: ActionType.BROKEN,
        reading_type: 'MANUAL',
        id_user: userId,
        photo: imageResult.url, // save the image filename
      };

      // Si el frontend envía la fecha y hora, usarla para updatedAt
      // Extraer solo la fecha/hora local sin conversión a UTC
      if (data.actionDateTime) {
        const localDateTime = data.actionDateTime.split(/[+-]\d{2}:\d{2}$/)[0];
        updateData.updatedAt = new Date(localDateTime + 'Z');
      }

      // Update the inventory as broken
      const updatedInventory = await tenantDb.inventory.update({
        where: { id },
        data: updateData,
      });

      // Emit the event, without waiting for the response
      const actionData: CreateInventoryActionDto = {
        id_inventory: updatedInventory.id,
        id_user: userId,
        id_client: clientId,
        action_type: ActionType.BROKEN,
        id_station: updatedInventory.id_station,
        reading_type: 'MANUAL',
        new_ml: 0, // broken bottles have no remaining ML
        previous_ml: inventoryExists.remainingML,
        actionDateTime: data.actionDateTime, // Pasar la fecha/hora del cliente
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
        operation: CounterOperation.DECREMENT,
      };

      // Emit the event to update the counter, without waiting for the response
      this.counterService.updateCounter(counterData);

      const { photo, ...dataToReturn } = updatedInventory;

      await this.checkoutBottleService.checkAndNotifyLowStock(
        inventoryExists.id_bottle,
        inventoryExists.id_station,
        clientId,
        ActionType.BROKEN,
      );

      return {
        inventory: dataToReturn,
      };
    } catch (error) {
      // Handle unique constraint violations and other errors
      return this.exceptionService.handleException(
        error,
        'processBrokenBottle',
        'inventory',
      );
    }
  }

  /**
   * Register give courtesy bottle from inventory
   */
  async processCourtesyBottle(
    id: number,
    clientId: number,
    userId: number,
    actionDateTime?: string,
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
        throw new UnprocessableEntityException(
          `Inventory with ID ${id} is already processed or not eligible for courtesy`,
        );
      }

      // Preparar datos de actualización
      const updateData: any = {
        status: ActionType.COURTESY,
        reading_type: 'MANUAL',
        id_user: userId,
        remainingML: 0, // courtesy bottles have no remaining ML
        lastUseML: inventoryExists.remainingML, // keep the last used ML for record
      };

      // Si el frontend envía la fecha y hora, usarla para updatedAt
      // Extraer solo la fecha/hora local sin conversión a UTC
      if (actionDateTime) {
        const localDateTime = actionDateTime.split(/[+-]\d{2}:\d{2}$/)[0];
        updateData.updatedAt = new Date(localDateTime + 'Z');
      }

      // Update the inventory as courtesy
      const updatedInventory = await tenantDb.inventory.update({
        where: { id },
        data: updateData,
      });

      // Emit the event, without waiting for the response
      const actionData: CreateInventoryActionDto = {
        id_inventory: updatedInventory.id,
        id_user: userId,
        id_client: clientId,
        action_type: ActionType.COURTESY,
        id_station: updatedInventory.id_station,
        reading_type: 'MANUAL',
        new_ml: 0, // courtesy bottles have no remaining ML
        previous_ml: inventoryExists.remainingML,
        actionDateTime: actionDateTime, // Pasar la fecha/hora del cliente
      };

      this.inventoryActionService.createInventoryAction(actionData);

      const counterData: UpdateCounterDto = {
        id_bottle: inventoryExists.id_bottle,
        id_client: clientId,
        quantity_bottles: 1, // decrement by 1
        operation: CounterOperation.DECREMENT,
      };

      // Emit the event to update the counter, without waiting for the response
      this.counterService.updateCounter(counterData);

      await this.checkoutBottleService.checkAndNotifyLowStock(
        inventoryExists.id_bottle,
        inventoryExists.id_station,
        clientId,
        ActionType.COURTESY,
      );

      return {
        inventory: updatedInventory,
      };
    } catch (error) {
      // Handle unique constraint violations and other errors
      return this.exceptionService.handleException(
        error,
        'processCourtesyBottle',
        'inventory',
      );
    }
  }

  /**
   * Process abandoned bottle
   */
  async processAbandonedBottle(
    id: number,
    clientId: number,
    userId: number,
    actionDateTime?: string,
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
        throw new UnprocessableEntityException(
          `Inventory with ID ${id} is not eligible for abandoned status. Only checked out bottles can be marked as abandoned`,
        );
      }

      // Preparar datos de actualización
      const updateData: any = {
        status: ActionType.ABANDONED,
        reading_type: 'MANUAL',
        id_user: userId,
        remainingML: 0, // abandoned bottles have no remaining ML
        lastUseML: inventoryExists.remainingML, // keep the last used ML for record
      };

      // Si el frontend envía la fecha y hora, usarla para updatedAt
      // Extraer solo la fecha/hora local sin conversión a UTC
      if (actionDateTime) {
        const localDateTime = actionDateTime.split(/[+-]\d{2}:\d{2}$/)[0];
        updateData.updatedAt = new Date(localDateTime + 'Z');
      }

      // Update the inventory as abandoned
      const updatedInventory = await tenantDb.inventory.update({
        where: { id },
        data: updateData,
      });

      // Emit the event, without waiting for the response
      const actionData: CreateInventoryActionDto = {
        id_inventory: updatedInventory.id,
        id_user: userId,
        id_client: clientId,
        action_type: ActionType.ABANDONED,
        id_station: updatedInventory.id_station,
        reading_type: 'MANUAL',
        new_ml: 0, // abandoned bottles have no remaining ML
        previous_ml: inventoryExists.remainingML,
        actionDateTime: actionDateTime, // Pasar la fecha/hora del cliente
      };

      this.inventoryActionService.createInventoryAction(actionData);

      // create a low event if the bottle is abandoned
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
        operation: CounterOperation.DECREMENT,
      };

      // Emit the event to update the counter, without waiting for the response
      this.counterService.updateCounter(counterData);

      await this.checkoutBottleService.checkAndNotifyLowStock(
        inventoryExists.id_bottle,
        inventoryExists.id_station,
        clientId,
        ActionType.ABANDONED,
      );

      return {
        inventory: updatedInventory,
      };
    } catch (error) {
      // Handle unique constraint violations and other errors
      return this.exceptionService.handleException(
        error,
        'processAbandonedBottle',
        'inventory',
      );
    }
  }

  /**
   * Restore bottle to inventory
   */
  async restoreBottle(
    id: number,
    clientId: number,
    userId: number,
    data: RestoreInventoryDto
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

      if (
        inventoryExists.status !== ActionType.BROKEN &&
        inventoryExists.status !== ActionType.COURTESY
      ) {
        throw new UnprocessableEntityException(
          `Inventory with ID ${id} is not eligible for restore`,
        );
      }

      // Update the inventory as restored
      const updatedInventory = await tenantDb.inventory.update({
        where: { id },
        data: {
          status: ActionType.CHECK_IN,
          reading_type: inventoryExists.status === "BROKEN" ? (data.readingType || 'MANUAL') : 'MANUAL',
          id_user: userId,
          remainingML: inventoryExists.status === "COURTESY" ? inventoryExists.bottle.milliliters ?? 0 : (data.levelDetected ?? inventoryExists.bottle.milliliters ?? 0),
          lastUseML: 0,
          current_cost: inventoryExists.bottle.cost ?? 0,
        },
      });

      // Emit the event, without waiting for the response
      const actionData: CreateInventoryActionDto = {
        id_inventory: updatedInventory.id,
        id_user: userId,
        id_client: clientId,
        action_type: ActionType.CHECK_IN,
        id_station: updatedInventory.id_station,
        reading_type: 'MANUAL',
        new_ml: updatedInventory.remainingML ?? 0,
        previous_ml: 0,
      };

      this.inventoryActionService.createInventoryAction(actionData);

      const counterData: UpdateCounterDto = {
        id_bottle: inventoryExists.id_bottle,
        id_client: clientId,
        quantity_bottles: 1, // increment by 1
        operation: CounterOperation.INCREMENT,
      };

      // Emit the event to update the counter, without waiting for the response
      this.counterService.updateCounter(counterData);


      return {
        inventory: updatedInventory,
      };
    } catch (error) {
      // Handle unique constraint violations and other errors
      return this.exceptionService.handleException(
        error,
        'restoreBottle',
        'inventory',
      );
    }
  }
}
