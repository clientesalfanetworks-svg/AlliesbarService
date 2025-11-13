import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreatePointSaleDto } from '../dto/create-point-sale.dto';
import { UpdatePointSaleDto } from '../dto/update-point-sale.dto';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { StatusInventory } from '@prisma/client';

@Injectable()
export class PointSaleServiceCreateAndUpdate {
  private readonly logger = new Logger(PointSaleServiceCreateAndUpdate.name);

  constructor(private readonly tenantPrisma: TenantPrismaService) { }
  async create(createPointSaleDto: CreatePointSaleDto, clientId: number, userId: number): Promise<any> {
    const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

    try {
      console.log('createPointSaleDto.isTax', createPointSaleDto.isTax);

      // normalize arrays
      const cocktails = createPointSaleDto.cocktails ?? [];
      const inventories = createPointSaleDto.inventories ?? [];

      // fetch cocktail prices
      const cocktailIds = cocktails.map((c) => c.id_cocktail);
      const cocktailsFromDb = cocktailIds.length
        ? await tenantDb.cocktailMenu.findMany({
          where: { id: { in: cocktailIds } },
          select: { id: true, price_sale: true, name: true },
        })
        : [];

      const cocktailPriceMap = new Map<number, { price_sale: number; name?: string }>();
      cocktailsFromDb.forEach((c) => cocktailPriceMap.set(c.id, { price_sale: c.price_sale, name: c.name }));

      // fetch inventories and join bottle info to determine price/cost
      const inventoryIds = inventories.map((i) => i.id_inventory);
      const inventoriesFromDb = inventoryIds.length
        ? await tenantDb.inventory.findMany({
          where: { id: { in: inventoryIds } },
          include: { bottle: true },
        })
        : [];

      const inventoryMap = new Map<number, any>();
      inventoriesFromDb.forEach((inv) => inventoryMap.set(inv.id, inv));

      // Ensure requested inventories are in status NEW
      for (const inv of inventories) {
        const dbInv = inventoryMap.get(inv.id_inventory);
        if (!dbInv) {
          throw new NotFoundException(`Inventory ${inv.id_inventory} not found`);
        }

        // tolerant check for the status property name
        const status =
          (dbInv as any).statusInventory ?? (dbInv as any).status_inventory ?? (dbInv as any).status;

        if (status !== 'NEW') {
          throw new NotFoundException(`Inventory ${inv.id_inventory} is not available (status=${status})`);
        }
      }

      // subtotal calculation
      let subtotal = 0;

      // cocktails subtotal
      for (const c of cocktails) {
        const qty = c.quantity ?? 1;
        const dbCocktail = cocktailPriceMap.get(c.id_cocktail);
        if (!dbCocktail) {
          throw new NotFoundException(`Cocktail ${c.id_cocktail} not found`);
        }
        subtotal += (dbCocktail.price_sale ?? 0) * qty;
      }

      // inventories subtotal (use only inventory.sale_price, qty = 1 per inventory)
      for (const inv of inventories) {
        const dbInv = inventoryMap.get(inv.id_inventory);

        // dbInv existence checked above
        const salePrice = (dbInv as any).sale_price;
        if (salePrice == null) {
          throw new NotFoundException(`Inventory ${inv.id_inventory} has no sale_price`);
        }

        subtotal += Number(salePrice); // one bottle per inventory entry
      }

      // tax handling and configuration
      let tax = 0;
      let appliedBeverageTax: string | null = null; // e.g. '18%'
      if ((createPointSaleDto as any).isTax === true) {
        // read configuration only; do NOT create defaults here (migrations must ensure existence)
        const config = await tenantDb.configuration.findFirst();
        if (!config) {
          throw new NotFoundException('Configuration not found. Please ensure configuration exists (run migrations).');
        }
        appliedBeverageTax = config.beverage_tax ?? '0%';
        // parse percentage "18%" -> 18
        const percent = Number(String(appliedBeverageTax).replace('%', '')) || 0;
        tax = (percent / 100) * subtotal;
      } else {
        tax = 0;
      }

      const totalToStore = subtotal + tax;

      // Persist PointSale and details in a transaction
      const result = await tenantDb.$transaction(async (tx) => {
        const sale = await tx.pointSale.create({
          data: {
            client: createPointSaleDto.client,
            payment_method: createPointSaleDto.payment_method,
            total: totalToStore,
            tax,
            id_user: userId,
            id_station: createPointSaleDto.id_station,
          },
        });

        // create cocktail detail rows
        if (cocktails.length > 0) {
          await Promise.all(
            cocktails.map((c) =>
              tx.detailtPointSaleCocktail.create({
                data: {
                  id_point_sale: sale.id,
                  id_cocktail: c.id_cocktail,
                  // cocktails may keep quantity
                  quantity: c.quantity
                },
              }),
            ),
          );
        }

        // create inventory detail rows and mark inventories as FINISHED
        if (inventories.length > 0) {
          await Promise.all(
            inventories.map(async (inv) => {
              await tx.detailtPointSaleInventory.create({
                data: {
                  id_point_sale: sale.id,
                  id_inventory: inv.id_inventory,
                  // no quantity field for inventories (one row = one bottle)
                },
              });

              // update inventory status -> FINISHED
              await tx.inventory.update({
                where: { id: inv.id_inventory },
                data: { status: StatusInventory.FINISHED },
              });
            }),
          );
        }

        // return sale with relations
        return tx.pointSale.findUnique({
          where: { id: sale.id },
          include: {
            DetailtPointSaleCocktail: { include: { cocktailMenu: true } },
            DetailtPointSaleInventory: { include: { inventory: { include: { bottle: true } } } },
          },
        });
      });

      // attach applied beverage tax info to response for client convenience
      return {
        ...result,
        appliedBeverageTax,
        computedSubtotal: subtotal,
      };
    } catch (error) {
      this.logger.error('Error creating point sale', error);
      throw error;
    }
  }

  async update(id: number, updatePointSaleDto: UpdatePointSaleDto, clientId: number, userId: number): Promise<any> {
    const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

    try {
      let subtotal = 0;  // Declare subtotal variable in outer scope
      const cocktails = (updatePointSaleDto as any).cocktails ?? [];
      const inventories = (updatePointSaleDto as any).inventories ?? [];

      // Initialize cocktailPriceMap for use in the update method
      const cocktailPriceMap = new Map<number, { price_sale: number; name?: string }>();

      // load existing sale and related detail rows
      const existing = await tenantDb.pointSale.findUnique({
        where: { id },
        include: {
          DetailtPointSaleCocktail: { include: { cocktailMenu: true } },
          DetailtPointSaleInventory: { include: { inventory: { include: { bottle: true } } } },
        },
      });
      if (!existing) throw new NotFoundException(`PointSale ${id} not found`);

      // detect whether client sent relation fields (presence vs undefined)
      const hasCocktails = 'cocktails' in (updatePointSaleDto as any);
      const hasInventories = 'inventories' in (updatePointSaleDto as any);

      // Si solo se quiere actualizar el id_station, hazlo directo y retorna el registro actualizado
      if ((updatePointSaleDto as any).id_station !== undefined && !hasCocktails && !hasInventories) {
        const updated = await tenantDb.pointSale.update({
          where: { id },
          data: {
            id_station: (updatePointSaleDto as any).id_station,
            id_user: userId,
          },
          include: {
            DetailtPointSaleCocktail: { include: { cocktailMenu: true } },
            DetailtPointSaleInventory: { include: { inventory: { include: { bottle: true } } } },
          },
        });

        return {
          ...updated,
          appliedBeverageTax: null,
          computedSubtotal: Number(updated.total ?? 0) - Number(updated.tax ?? 0),
        };
      }

      // If user didn't provide any relation arrays, only apply scalar updates (unless they provided isTax)
      if (!hasCocktails && !hasInventories) {
        // simple scalar update (client/payment_method or toggle isTax)
        const simpleUpdateData: any = {};
        if ((updatePointSaleDto as any).client !== undefined) simpleUpdateData.client = (updatePointSaleDto as any).client;
        if ((updatePointSaleDto as any).payment_method !== undefined) simpleUpdateData.payment_method = (updatePointSaleDto as any).payment_method;
        if ((updatePointSaleDto as any).amount_paid !== undefined) simpleUpdateData.amount_paid = (updatePointSaleDto as any).amount_paid;
        if ((updatePointSaleDto as any).change !== undefined) simpleUpdateData.change = (updatePointSaleDto as any).change;
        if ((updatePointSaleDto as any).isPaid !== undefined) simpleUpdateData.isPaid = (updatePointSaleDto as any).isPaid;
        // If user toggles tax we must recompute subtotal from existing relations (do not trust stored total)
        if ((updatePointSaleDto as any).isTax !== undefined) {
          // recalc subtotal from existing details
          subtotal = 0;
          // cocktails from existing (existing details include cocktailMenu)
          for (const d of existing.DetailtPointSaleCocktail ?? []) {
            const qty = (d as any).quantity ?? 1;
            const price = (d as any).cocktailMenu?.price_sale ?? 0;
            subtotal += Number(price) * qty;
          }
          // inventories from existing (one bottle each)
          for (const d of existing.DetailtPointSaleInventory ?? []) {
            const salePrice = (d as any).inventory?.sale_price;
            if (salePrice == null) throw new NotFoundException(`Existing inventory ${(d as any).id_inventory} has no sale_price`);
            subtotal += Number(salePrice);
          }

          const isTax = Boolean((updatePointSaleDto as any).isTax);
          let tax = 0;
          let appliedBeverageTax: string | null = null;
          if (isTax) {
            const config = await tenantDb.configuration.findFirst();
            if (!config) {
              throw new NotFoundException('Configuration not found. Please ensure configuration exists (run migrations).');
            }
            appliedBeverageTax = config.beverage_tax ?? '0%';
            const percent = Number(String(appliedBeverageTax).replace('%', '')) || 0;
            tax = (percent / 100) * subtotal;
          } else {
            tax = 0;
          }

          simpleUpdateData.total = subtotal + tax;
          simpleUpdateData.tax = tax;


          // apply update and return
          const updated = await tenantDb.pointSale.update({
            where: { id },
            data: {
              ...simpleUpdateData,
              id_user: userId,
            },
            include: {
              DetailtPointSaleCocktail: { include: { cocktailMenu: true } },
              DetailtPointSaleInventory: { include: { inventory: { include: { bottle: true } } } },
            },
          });

          return {
            ...updated,
            appliedBeverageTax: appliedBeverageTax ?? null,
            computedSubtotal: subtotal,
          };
        }

        // If no isTax toggle, perform simple scalar update without touching relations/totals
        const updated = await tenantDb.pointSale.update({
          where: { id },
          data: {
            ...simpleUpdateData,
            id_user: userId,
          },
          include: {
            DetailtPointSaleCocktail: { include: { cocktailMenu: true } },
            DetailtPointSaleInventory: { include: { inventory: { include: { bottle: true } } } },
          },
        });

        return {
          ...updated,
          appliedBeverageTax: null,
          computedSubtotal: Number(existing.total ?? 0) - Number(existing.tax ?? 0),
        };
      }

      // --- If we reach here, user provided relations (cocktails and/or inventories) and we must process them ---
      const result = await tenantDb.$transaction(async (tx) => {
        // compute existing subtotal from existing details
        let existingSubtotal = 0;
        const existingCocktailsById = new Map<number, any>();
        for (const d of existing.DetailtPointSaleCocktail ?? []) {
          const qty = (d as any).quantity ?? 1;
          const price = (d as any).cocktailMenu?.price_sale ?? 0;
          existingSubtotal += Number(price) * qty;
          existingCocktailsById.set((d as any).id_cocktail, d);
        }
        const existingInventoryIds = new Set<number>();
        const existingInventoryDetails = new Map<number, any>();
        for (const d of existing.DetailtPointSaleInventory ?? []) {
          const sale = (d as any).inventory?.sale_price;
          if (sale == null) throw new NotFoundException(`Existing inventory ${(d as any).id_inventory} has no sale_price`);
          existingSubtotal += Number(sale);
          existingInventoryIds.add((d as any).id_inventory);
          existingInventoryDetails.set((d as any).id_inventory, d);
        }

        // track subtotals to calculate final amount
        let addedSubtotal = 0;
        let subtractedSubtotal = 0;

        // --- Process COCKTAILS ---
        if (hasCocktails && Array.isArray(cocktails)) {
          for (const c of cocktails) {
            // If isDelete is true, remove this cocktail
            if (c.isDelete === true) {
              const existingDetail = existingCocktailsById.get(c.id_cocktail);
              if (existingDetail) {
                const currentQty = existingDetail.quantity ?? 1;
                const qtyToRemove = Number(c.quantity ?? 1);
                const newQty = currentQty - qtyToRemove;

                if (newQty <= 0) {
                  // Solo elimina si la cantidad llega a 0
                  await tx.detailtPointSaleCocktail.delete({ where: { id: existingDetail.id } });
                } else {
                  // Decrementa la cantidad
                  await tx.detailtPointSaleCocktail.update({
                    where: { id: existingDetail.id },
                    data: { quantity: newQty }
                  });
                }
              }
            } else {
              // This is an addition - add or increment
              const qtyToAdd = Number(c.quantity ?? 1);
              const dbCocktail = cocktailPriceMap.get(c.id_cocktail) ?? (await tx.cocktailMenu.findUnique({
                where: { id: c.id_cocktail },
                select: { price_sale: true }
              }));

              if (!dbCocktail) throw new NotFoundException(`Cocktail ${c.id_cocktail} not found`);

              const existingDetail = existingCocktailsById.get(c.id_cocktail);
              if (existingDetail) {
                // Increment existing quantity
                const newQty = (existingDetail.quantity ?? 0) + qtyToAdd;
                await tx.detailtPointSaleCocktail.update({
                  where: { id: existingDetail.id },
                  data: { quantity: newQty },
                });
              } else {
                // Create new detail row
                await tx.detailtPointSaleCocktail.create({
                  data: {
                    id_point_sale: id,
                    id_cocktail: c.id_cocktail,
                    quantity: qtyToAdd,
                  },
                });
              }

              addedSubtotal += (dbCocktail.price_sale ?? 0) * qtyToAdd;
            }
          }
        }

        // --- Process INVENTORIES ---
        if (hasInventories && Array.isArray(inventories)) {
          for (const inv of inventories) {
            // If isDelete is true, remove this inventory and set it back to NEW
            if (inv.isDelete === true) {
              const inventoryId = inv.id_inventory;
              if (existingInventoryIds.has(inventoryId)) {
                // Get details to calculate subtracted amount
                const existingDetail = existingInventoryDetails.get(inventoryId);
                const salePrice = existingDetail?.inventory?.sale_price ?? 0;
                subtractedSubtotal += Number(salePrice);

                // Delete the inventory detail row
                await tx.detailtPointSaleInventory.delete({
                  where: { id: existingDetail.id }
                });

                // Set inventory back to NEW
                await tx.inventory.update({
                  where: { id: inventoryId },
                  data: { status: StatusInventory.NEW }
                });

                // Update tracking
                existingInventoryIds.delete(inventoryId);
              }
            } else {
              // This is an addition - only add if not already linked
              const inventoryId = inv.id_inventory;
              if (!existingInventoryIds.has(inventoryId)) {
                // Check inventory exists and is NEW
                const inventory = await tx.inventory.findFirst({
                  where: { id: inventoryId, status: StatusInventory.NEW },
                  select: { id: true, sale_price: true }
                });

                if (!inventory) {
                  throw new NotFoundException(`Inventory ${inventoryId} not found or not in NEW status`);
                }

                // Create detail link and mark as FINISHED
                await tx.detailtPointSaleInventory.create({
                  data: {
                    id_point_sale: id,
                    id_inventory: inventoryId
                  }
                });

                await tx.inventory.update({
                  where: { id: inventoryId },
                  data: { status: StatusInventory.FINISHED }
                });

                // Track addition
                addedSubtotal += Number(inventory.sale_price ?? 0);
                existingInventoryIds.add(inventoryId);
              }
            }
          }
        }

        // Calculate final subtotal
        subtotal = existingSubtotal + addedSubtotal - subtractedSubtotal;

        // Tax calculation - if user provided isTax use it, otherwise preserve existing tax state
        const hasIsTax = 'isTax' in (updatePointSaleDto as any);
        const isTaxFlag = hasIsTax ? Boolean((updatePointSaleDto as any).isTax) : (Number(existing.tax ?? 0) > 0);

        let tax = 0;
        let appliedBeverageTax: string | null = null;

        if (isTaxFlag) {
          const config = await tx.configuration.findFirst();
          if (!config) {
            throw new NotFoundException('Configuration not found. Please ensure configuration exists (run migrations).');
          }
          appliedBeverageTax = config.beverage_tax ?? '0%';
          const percent = Number(String(appliedBeverageTax).replace('%', '')) || 0;
          tax = (percent / 100) * subtotal;
        } else {
          tax = 0;
        }

        const totalToStore = subtotal + tax;

        // Update point sale main record
        const updateData: any = {
          total: totalToStore,
          tax,
          id_user: userId,
        };

        if ((updatePointSaleDto as any).client !== undefined) updateData.client = (updatePointSaleDto as any).client;
        if ((updatePointSaleDto as any).payment_method !== undefined) updateData.payment_method = (updatePointSaleDto as any).payment_method;
        if ((updatePointSaleDto as any).isPaid !== undefined) {
          updateData.isPaid = (updatePointSaleDto as any).isPaid;
          if (updateData.isPaid === true) {
            const isPaidPrisma = await tx.pointSale.findUnique({ where: { id }, select: { isPaid: true } });
            if (isPaidPrisma?.isPaid === true) {
              throw new ConflictException('Sale is already marked as paid.');
            } else {
              if ((updatePointSaleDto as any).amount_paid !== undefined) {
                updateData.amount_paid = (updatePointSaleDto as any).amount_paid
                if (updateData.amount_paid >= totalToStore) {
                  updateData.isPaid = true;
                } else {
                  throw new ConflictException('Amount paid is less than total sale amount.');
                }
              };
              if ((updatePointSaleDto as any).change !== undefined) {
                updateData.change = (updatePointSaleDto as any).change;
                const changereal = updateData.amount_paid - totalToStore;
                console.log('totalToStore', updateData.amount_paid, totalToStore);
                if (updateData.change !== changereal) {
                  throw new ConflictException(`Change amount ${updateData.change} does not match the computed change ${changereal}.`);
                }
              }
            }
          }
        }
        await tx.pointSale.update({
          where: { id },
          data: updateData,
        });

        // return updated sale with relations
        return tx.pointSale.findUnique({
          where: { id },
          include: {
            DetailtPointSaleCocktail: { include: { cocktailMenu: true } },
            DetailtPointSaleInventory: { include: { inventory: { include: { bottle: true } } } },
          },
        });
      });

      return {
        ...result,
        appliedBeverageTax: null,
        computedSubtotal: subtotal,
      };
    } catch (error) {
      this.logger.error('Error updating point sale', error);
      throw error;
    }
  }
}