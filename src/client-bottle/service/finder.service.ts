import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { firstValueFrom } from "rxjs";
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { PaginationClientBottleService } from 'src/common/service/pagination/client/bottle/paginate-client-bottle.service';
import { FilterClientBottleDto } from 'src/client-bottle/dto/filter-client-bottle.dto';
import { PaginatedResponse } from 'src/common/service/interfaces/pagination-service';

@Injectable()
export class FinderClientBottleService {
    private readonly logger = new Logger(FinderClientBottleService.name);
    private readonly upcApiUrl = 'https://ne28kaqljg.execute-api.us-east-1.amazonaws.com/upc';

    constructor(
        private readonly httpService: HttpService,
        private readonly tenantPrisma: TenantPrismaService,
        private readonly paginationClientBottle: PaginationClientBottleService,
    ) { }

    private normalizeToken(s?: string) {
        if (!s) return '';
        return s
            .trim()
            .toUpperCase()
            .normalize('NFKD') // remove accents where possible
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^A-Z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '');
    }

    private mapToCategoryBottle(original?: string) {
        if (!original) return original ?? '';
        const v = original.toLowerCase();

        // heuristics -> preferred explicit mappings
        if (v.includes('whisk')) return 'WHISKEY';
        if (v.includes('vodka')) return 'VODKA';
        if (v.includes('rum')) return 'RUM';
        if (v.includes('tequila')) return 'TEQUILA';
        if (v.includes('mezcal')) return 'MEZCAL';
        if (v.includes('gin')) return 'GIN';
        if (v.includes('brandy') || v.includes('cognac')) return 'BRANDY';
        if (v.includes('wine')) return 'WINE';
        if (v.includes('beer')) return 'BEER';
        if (v.includes('cider')) return 'CIDER';
        if (v.includes('sake')) return 'SAKE';
        if (v.includes('mead')) return 'MEAD';
        if (v.includes('pisco')) return 'PISCO';
        if (v.includes('grappa')) return 'GRAPPA';
        if (v.includes('rakia') || v.includes('ouzo')) return 'RAKIA';
        if (v.includes('liqueur')) return 'LIQUEUR';
        if (v.includes('amaretto')) return 'AMARETTO';
        if (v.includes('baileys')) return 'BAILEYS';
        if (v.includes('limoncello')) return 'LIMONCELLO';
        if (v.includes('bourbon')) return 'BOURBON';

        // validate against allowed category tokens (schema values)
        const allowed = new Set([
          'WHISKEY','WHISKY','VODKA','RUM','TEQUILA','MEZCAL','GIN','AGUARDIENTE','BRANDY','COGNAC',
          'WINE','BEER','CIDER','SAKE','MEAD','PISCO','GRAPPA','BACANORA','SOTOL','RAICILLA','BAIJIU','SOJU',
          'OUZO','RAKIA','LIQUEUR','AMARETTO','BAILEYS','LIMONCELLO','CHARTREUSE','PULQUE','BOURBON','MOONSHINE',
          'CACHAÇA','FERNET','CLERICOT','CARAJILLO'
        ]);

        const token = this.normalizeToken(original);
        if (allowed.has(token)) return token;

        // try uppercase without accents/spaces
        const simple = original.replace(/[^A-Za-z0-9]+/g, '_').toUpperCase();
        if (allowed.has(simple)) return simple;

        // fallback: return normalized original so admin can see a standard string
        return token;
    }

    private mapToTypeBottle(original?: string) {
        if (!original) return original ?? '';
        const v = original.toLowerCase();

        // specific heuristics
        if (v.includes('beer')) {
            if (v.includes('dark') || v.includes('stout') || v.includes('porter')) return 'DARK_BEER';
            if (v.includes('craft')) return 'CRAFT';
            return 'DARK_BEER';
        }
        if (v.includes('red wine') || (v.includes('wine') && v.includes('red'))) return 'RED_WINE';
        if (v.includes('ros') || v.includes('rose') || v.includes('rosé')) return 'ROSÉ';
        if (v.includes('white') && v.includes('wine')) return 'WHITE';
        if (v.includes('sparkling')) return 'SPARKLING';
        if (v.includes('vodka') || v.includes('clear')) return 'CLEAR';
        if (v.includes('light')) return 'LIGHT';
        if (v.includes('aged') || v.includes('old') || v.includes('extra') || v.includes('añejo') || v.includes('anejo')) return 'AGED';
        if (v.includes('flav') || v.includes('flavored')) return 'FLAVORED';
        if (v.includes('tamarind')) return 'TAMARIND_VODKA';
        if (v.includes('pasteur')) return 'PASTEURIZED';
        if (v.includes('natural')) return 'NATURAL';
        if (v.includes('ferment')) return 'FERMENTED';
        if (v.includes('gold')) return 'GOLD';
        if (v.includes('craft')) return 'CRAFT';
        if (v.includes('red') && !v.includes('wine')) return 'RED';
        if (v.includes('orange')) return 'ORANGE';

        // allowed type tokens from schema
        const allowedTypes = new Set([
          'DARK_BEER','RED_WINE','TAMARIND_VODKA','DARK','CLEAR','LIGHT','CRAFT','WHITE','ROSÉ','RED',
          'ORANGE','FLAVORED','GOLD','AGED','OLD','EXTRA_OLD','NATURAL','FERMENTED','PASTEURIZED','SPARKLING'
        ]);

        // candidate from normalizeToken
        const candidate = this.normalizeToken(original);
        if (allowedTypes.has(candidate)) return candidate;

        // some inputs already come in enum-like form (ANEJO_CRISTALINO_TEQUILA) — try find known token inside
        for (const t of allowedTypes) {
          if (original.toUpperCase().includes(t.replace(/[^A-Z0-9]+/g, '_'))) return t;
        }

        // try simple uppercase without accents/spaces
        const simple = original.replace(/[^A-Za-z0-9]+/g, '_').toUpperCase();
        if (allowedTypes.has(simple)) return simple;

        // fallback to a safe default that exists in enum
        return 'NATURAL';
    }

    // new: map color to Prisma Color enum tokens (BLACK | WHITE)
    private mapToColor(original?: string) {
        if (!original) return 'BLACK';
        const v = original.toLowerCase();

        // heuristics
        if (v.includes('white') || v.includes('blanco')) return 'WHITE';
        if (v.includes('black') || v.includes('negro')) return 'BLACK';

        // try normalized token
        const token = this.normalizeToken(original);
        const allowed = new Set(['BLACK', 'WHITE']);
        if (allowed.has(token)) return token;

        // try simple uppercase without accents/spaces
        const simple = original.replace(/[^A-Za-z0-9]+/g, '_').toUpperCase();
        if (allowed.has(simple)) return simple;

        // fallback safe default
        return 'BLACK';
    }

    // convierte strings como "97.95 €" o "1.234,56€" a number
    private parseRetailPrice(original?: string | number): number {
        if (original == null) return 0;
        if (typeof original === 'number') return original;

        let s = String(original).trim();
        // mantener solo dígitos, puntos, comas y signo negativo
        s = s.replace(/[^\d\.,-]/g, '');

        if (s === '') return 0;

        // si contiene ambos separadores, determinar cuál es decimal según la última aparición
        if (s.includes('.') && s.includes(',')) {
            if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
                // formato: "1.234,56" -> eliminar miles (.) y reemplazar decimal (,) por .
                s = s.replace(/\./g, '').replace(',', '.');
            } else {
                // formato: "1,234.56" -> eliminar miles (,) y dejar .
                s = s.replace(/,/g, '');
            }
        } else if (s.includes(',')) {
            // solo comas: si termina con ,dd considerarla decimal, sino eliminar comas
            if (/,?\d{1,2}$/.test(s) && s.indexOf(',') === s.length - (s.match(/,\d+$/)?.[0]?.length ?? 0)) {
                s = s.replace(',', '.');
            } else {
                s = s.replace(/,/g, '');
            }
        } else {
            // solo puntos -> eliminar posibles separadores de miles si hay más de one and last isn't decimal? simplest: keep as is
        }

        const n = parseFloat(s);
        return Number.isFinite(n) ? n : 0;
    }

    /**
       * Busca información de una botella por su código UPC/barcode
       * @param upc Código UPC de la botella (12 o 13 dígitos)
       * @returns Información detallada de la botella o mensaje de error
       */
    async findBottleByUpc(upc: string): Promise<any> {
        try {
            this.logger.log(`Buscando información para UPC: ${upc}`);

            // Validar formato del UPC antes de hacer la llamada
            if (!/^\d{12,13}$/.test(upc)) {
                return {
                    success: false,
                    message: 'El código UPC debe ser una cadena numérica de 12 o 13 dígitos',
                    statusCode: 400
                };
            }

            // Llamada a la API externa
            const response = await firstValueFrom(
                this.httpService.post(this.upcApiUrl, { upc }, {
                    headers: {
                        'Content-Type': 'application/json'
                    }
                })
            );

            // Si llegamos aquí, la respuesta fue exitosa (status 200)
            this.logger.log(`Información obtenida exitosamente para UPC: ${upc}`);
            const data = response.data;
            const allNull =
                data &&
                Object.keys(data).length > 0 &&
                Object.entries(data).filter(([k]) =>
                    [
                        'name',
                        'brand',
                        'type',
                        'category',
                        'volume_ml',
                        'height_cm',
                        'color',
                        'country_of_origin',
                        'manufacture',
                        'retail_price'
                    ].includes(k)
                ).every(([, v]) => v === null);

            if (allNull) {
                return {
                    statusCode: 404,
                    message: 'No se encontró información para el UPC proporcionado'
                };
            }
            if (data.statusCode === 400) {
                return data;
            }

            // Mapear la respuesta al formato esperado por nuestra aplicación
            const normalizedData = {
                upc: data.upc ?? "N/A",
                name: data.name ?? "N/A",
                brand: data.brand ?? "N/A",
                // mapear category/type a tokens del enum cuando sea posible
                type: this.mapToTypeBottle(data.type ?? data.category) || this.normalizeToken(data.type),
                category: this.mapToCategoryBottle(data.category ?? data.type) || this.normalizeToken(data.category),
                volume_ml: data.volume_ml ?? 0,
                height_cm: data.height_cm ?? 0,
                color: this.mapToColor(data.color ?? data.category ?? data.type),
                country_of_origin: data.country_of_origin ?? "N/A",
                manufacture: data.manufacture ?? "N/A",
                retail_price: this.parseRetailPrice(data.retail_price),
            };

            return {
                data: normalizedData
            };

        } catch (error) {
            // Manejar errores de la API
            if (error.response) {
                const statusCode = error.response.status;
                const errorMessage = error.response.data?.message || 'Error desconocido al consultar UPC';

                this.logger.error(`Error al consultar UPC (${statusCode}): ${errorMessage}`);

                return {
                    success: false,
                    message: errorMessage,
                    statusCode
                };
            }

            // Errores no relacionados con la respuesta de la API
            this.logger.error(`Error al consultar información de UPC: ${error.message}`);
            return {
                success: false,
                message: 'Error al consultar el servicio de UPC',
                error: error.message,
                statusCode: 500
            };
        }
    }

    /**
     * Paginado de BottleClient en la DB del tenant.
     * @param clientId id del cliente/tenant
     * @param page página (default 1)
     * @param limit items por página (default 10)
     * @param filters filtros tipo FilterClientBottleDto
     * @param activatePaginated si false devuelve todos los registros
     */
    async findClientBottlesPaginated(
      clientId: number,
      page = 1,
      limit = 10,
      filters?: FilterClientBottleDto,
      activatePaginated = true,
      isInventory = false
    ): Promise<PaginatedResponse<any>> {
      try {
        this.logger.log(`Paginando BottleClient para tenant ${clientId} page=${page} limit=${limit}`);
        const tenantDb = await this.tenantPrisma.getClientDbConnection(clientId);
        const result = await this.paginationClientBottle.paginateClientBottle({
          prisma: tenantDb,
          page,
          limit,
          filters,
          activatePaginated,
          isInventory
        });
        return result;
      } catch (err) {
        this.logger.error(`Error en paginado BottleClient tenant ${clientId}: ${err?.message ?? err}`);
        throw err;
      }
    }
}