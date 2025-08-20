import { Injectable, Logger } from '@nestjs/common';
import { PaginationLabelService } from 'src/common/service/pagination/inventory/paginate-label.service';
import { FilterLabelDto } from '../dto/filter-label.dto';
import { PaginatedResponse } from 'src/common/service/interfaces/pagination-service';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { QrcodeService } from 'src/common/service/qrcode.service';

@Injectable()
export class FinderLabelService {
  private readonly logger = new Logger(FinderLabelService.name);

  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private readonly paginateLabel: PaginationLabelService,
    private readonly qrcodeService: QrcodeService,
  ) {}

  /**
   * Obtiene InventoryLabel paginados (tenant) y añade representación del QR en base64.
   */
  async findAllPaginated(
    clientId: number,
    page: number = 1,
    limit: number = 10,
    filters: FilterLabelDto = {},
    activatePaginated: boolean = true,
  ): Promise<PaginatedResponse<any>> {
    try {
      const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);

      const paginatedResult = await this.paginateLabel.paginateLabel({
        prisma: tenantDb,
        page,
        limit,
        filters,
        activatePaginated,
      });

      await this.transformQRCodes(paginatedResult.items);

      if (paginatedResult.nextPages && paginatedResult.nextPages.length > 0) {
        for (const p of paginatedResult.nextPages) {
          await this.transformQRCodes(p.items);
        }
      }

      return paginatedResult;
    } catch (error) {
      this.logger.error(`Error al obtener inventory labels paginados: ${error?.message ?? error}`);
      throw error;
    }
  }

  /**
   * Genera/adjunta representación base64 del QR para cada label.
   * Campo añadido en respuesta: QRCode (data URL)
   */
  private async transformQRCodes(items: any[]): Promise<void> {
    if (!Array.isArray(items) || items.length === 0) return;

    await Promise.all(
      items.map(async (item) => {
        try {
          // generar QR data URL que apunte al recurso de label (ajusta esquema si hace falta)
          item.QRCode = await this.qrcodeService.generateQRAsDataURL(
            `allies-bar://inventory/${item.id}`
          );
        } catch (err) {
          this.logger.error(`Error generando QR para label ${item?.id}: ${err?.message ?? err}`);
          // no lanzar: devolver el resto de items aunque falle uno
        }
      }),
    );
  }
}