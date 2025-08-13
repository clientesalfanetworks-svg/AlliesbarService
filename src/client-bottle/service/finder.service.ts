import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { firstValueFrom } from "rxjs";

@Injectable()
export class FinderClientBottleService {
    private readonly logger = new Logger(FinderClientBottleService.name);
    private readonly upcApiUrl = 'https://ne28kaqljg.execute-api.us-east-1.amazonaws.com/upc';

    constructor(private readonly httpService: HttpService) { }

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
                type: data.type ?? "N/A",
                category: data.category ?? "N/A",
                volume_ml: data.volume_ml ?? 0,
                height_cm: data.height_cm ?? 0,
                color: data.color ?? "N/A",
                country_of_origin: data.country_of_origin ?? "N/A",
                manufacture: data.manufacture ?? "N/A",
                retail_price: data.retail_price ?? 0,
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
}