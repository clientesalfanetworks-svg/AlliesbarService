import { Injectable } from '@nestjs/common';

@Injectable()
export class LowStockService {
  /**
   * Retorna los ids de botella (id_bottle_client) que están en low stock
   * para una estación dada. Si idBottle opcional está presente, la función
   * sólo evaluará esa botella.
   */
  async getLowStockBottleIds(prisma: any, idStation: number, idBottle?: number): Promise<number[]> {
    try {
      if (!idStation) return [];

      const configs = await prisma.bottleConfigStation.findMany({
        where: {
          id_type_station: idStation,
          min_stock: { gt: 0 }
        },
        select: {
          id_bottle_client: true,
          id_type_station: true,
          min_stock: true
        }
      });

      if (!configs || configs.length === 0) return [];

      const ids: number[] = [];
      for (const cfg of configs) {
        if (idBottle && idBottle !== cfg.id_bottle_client) continue;

        const count = await prisma.inventory.count({
          where: {
            id_bottle: cfg.id_bottle_client,
            id_station: cfg.id_type_station,
            status: { in: ['NEW', 'CHECK_IN', 'CHECK_OUT'] }
          }
        });

        if (count < cfg.min_stock) ids.push(cfg.id_bottle_client);
      }

      return Array.from(new Set(ids));
    } catch (err) {
      console.error('LowStockService.getLowStockBottleIds error:', err);
      return [];
    }
  }
}