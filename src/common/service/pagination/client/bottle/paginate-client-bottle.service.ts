import { Injectable, Logger } from '@nestjs/common';
import { PaginatedResponse } from 'src/common/service/interfaces/pagination-service'; 
import { PaginationService } from '../../pagination.service';
import { FilterClientBottleDto } from 'src/client-bottle/dto/filter-client-bottle.dto';
import { QrcodeService } from 'src/common/service/qrcode.service';

@Injectable()
export class PaginationClientBottleService {
  private readonly logger = new Logger(PaginationClientBottleService.name);

  constructor(
    private readonly paginationService: PaginationService,
    private readonly qrcodeService: QrcodeService,
  ) {}

  async paginateClientBottle<T>(options: {
    prisma: any;
    page?: number;
    limit?: number;
    filters?: FilterClientBottleDto;
    activatePaginated?: boolean;
  }): Promise<PaginatedResponse<T>> {
    try {
      const {
        prisma,
        page = 1,
        limit = 10,
        filters,
        activatePaginated = true,
      } = options;

      const finalActivatePaginated =
        filters?.activatePaginated !== undefined
          ? filters.activatePaginated
          : activatePaginated;

      const result = await this.paginationService.paginateEntity<T>({
        prisma,
        // prisma model name used in tenant DB (see prisma client schema)
        entity: 'bottleClient',
        page,
        limit,
        filters,
        orderBy: { id: 'desc' },
        activatePaginated: finalActivatePaginated,
        buildWhereClause: (f) => this.buildClientBottleWhereClause(f),
      });

      // attach QR data URLs to returned items (and nextPages)
      await this.attachQRCodes(result);

      // Agrega la cantidad de botellas a cada item
      await this.attachBottleCounts(prisma, (result as any).items);
      if ((result as any).nextPages && Array.isArray((result as any).nextPages)) {
        for (const page of (result as any).nextPages) {
          await this.attachBottleCounts(prisma, page.items);
        }
      }

      return result;
    } catch (error) {
      this.logger.error('Error paginating client bottles:', error);
      throw new Error(`Error paginating client bottles: ${error.message}`);
    }
  }

  private async attachQRCodes<T>(paginated: PaginatedResponse<T>) {
    if (!paginated) return;

    const processItems = async (items: any[]) => {
      if (!Array.isArray(items) || items.length === 0) return;
      await Promise.all(
        items.map(async (it) => {
          try {
            // prefer QRCode field, fallback to barcode or id
            const identifier = it?.QRCode ?? it?.QR ?? it?.barcode ?? it?.id;
            const uri = `allies-bar://bottles/${identifier}`;
            const qrDataUrl = await this.qrcodeService.generateQRAsDataURL(uri);
            // add a friendly field with the data URL, keep original fields intact
            it.QR = qrDataUrl;
          } catch (err) {
            this.logger.warn(`Failed to generate QR for bottle id=${it?.id}: ${err?.message ?? err}`);
          }
        })
      );
    };

    await processItems((paginated as any).items);
    if ((paginated as any).nextPages && Array.isArray((paginated as any).nextPages)) {
      for (const page of (paginated as any).nextPages) {
        await processItems(page.items);
      }
    }
  }

  private async attachBottleCounts(prisma: any, items: any[]) {
    if (!Array.isArray(items) || items.length === 0) return;
    await Promise.all(
      items.map(async (item) => {
        try {
          // Busca todos los Count relacionados a la botella
          const counts = await prisma.count.findMany({
            where: { id_bottle: item.id },
            select: { number_bottles: true }
          });
          // Suma la cantidad total
          item.totalBottles = counts.reduce((sum, c) => sum + (c.number_bottles ?? 0), 0);
        } catch (err) {
          item.totalBottles = 0;
        }
      })
    );
  }

  private buildClientBottleWhereClause(filters?: FilterClientBottleDto): any {
    const where: any = {};
    if (!filters) return where;

    if (filters.id) where.id = filters.id;
    if (filters.brand) where.brand = filters.brand;
    if (filters.type) where.type = filters.type;
    if (filters.category) where.category = filters.category;
    if (filters.color) where.color = filters.color;
    if ((filters as any).id_user) where.id_user = (filters as any).id_user;
    if (filters.barcode) where.barcode = filters.barcode;

    // Search: name, brand, barcode, global_id (as string)
    if (filters.search && filters.search.trim() !== '') {
      const s = filters.search.trim();
      const or: any[] = [
        { name: { startsWith: s } },
        { brand: { startsWith: s } },
        { barcode: { startsWith: s } },
      ];
      // if search is numeric, also try matching global_id or id
      if (/^\d+$/.test(s)) {
        or.push({ id: Number(s) });
      }
      where.OR = or;
    }

    return where;
  }
}