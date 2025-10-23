import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "src/prisma/tenant-prisma.service";
import { ExceptionService } from "src/common/service/exception.service";
import { StatusInventory } from "@prisma/client";

@Injectable()
export class RemovePointService {
  private readonly logger = new Logger(RemovePointService.name);

  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private readonly exceptionService: ExceptionService,
  ) {}

  /**
   * Remove a pointSale and its detail relations.
   * - Deletes cocktail detail rows
   * - Deletes inventory detail rows and returns inventories to StatusInventory.NEW
   */
  async remove(id: number, clientId: number): Promise<{ id: number; deleted: boolean }> {
    const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

    try {
      const existing = await tenantDb.pointSale.findUnique({
        where: { id },
        include: {
          DetailtPointSaleInventory: { include: { inventory: true } },
          DetailtPointSaleCocktail: true,
        },
      });

      if (!existing) {
        throw new NotFoundException(`PointSale ${id} not found`);
      }

      await tenantDb.$transaction(async (tx) => {
        // Remove inventory details and set inventory status back to NEW
        for (const det of existing.DetailtPointSaleInventory ?? []) {
          await tx.detailtPointSaleInventory.delete({ where: { id: det.id } });
          await tx.inventory.update({
            where: { id: det.id_inventory },
            data: { status: StatusInventory.NEW },
          });
        }

        // Remove cocktail detail rows
        if (existing.DetailtPointSaleCocktail?.length) {
          await Promise.all(
            existing.DetailtPointSaleCocktail.map((d) =>
              tx.detailtPointSaleCocktail.delete({ where: { id: d.id } }),
            ),
          );
        }

        // Delete the pointSale record
        await tx.pointSale.delete({ where: { id } });
      });

      return { id, deleted: true };
    } catch (error) {
      this.logger.error(`Error removing pointSale ${id}`, error);
      throw this.exceptionService.handleException(error, "remove", "pointSale");
    }
  }
}