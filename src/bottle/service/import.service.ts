import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationService } from 'src/notification/notification.service';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { 
  CategoryBottle, 
  TypeBottle, 
  Color, 
  StatusNotification 
} from '@prisma/client';

interface CsvBottleRow {
  'UPC/EAN': string;
  Name: string;
  'Image URL': string;
  Brand: string;
  Category: string;
  'Country of Origin': string;
  'Volume(ml)': string;
  'Height (cm)': string;
  // Otros campos opcionales que podrían venir en el CSV
  'Type'?: string;
  'Manufacture'?: string;
  'Retail Price'?: string;
  'Cost'?: string;
  'Container'?: string;
  'Color'?: string;
  'Production Date'?: string;
}

@Injectable()
export class BottleImportService {
  private readonly logger = new Logger(BottleImportService.name);
  // Almacenar progreso en memoria
  private importProgress = new Map<string, any>();

  // Convertir enums a Sets para búsquedas eficientes
  private readonly validCategoriesAdmin = new Set(Object.values(CategoryBottle));
  private readonly validTypesAdmin = new Set(Object.values(TypeBottle));
  private readonly validColors = new Set(Object.values(Color));

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
    @InjectQueue('bottle-import') private importQueue: Queue,
  ) {}

  /**
   * Método público para encolar una importación CSV y devolver inmediatamente
   */
  async queueImportFromCsv(csvFile: Express.Multer.File, superAdminId: number) {
    try {
      // Generar ID único para este trabajo
      const jobId = `import-${Date.now()}-${superAdminId}`;
      
      // Inicializar el progreso en memoria
      this.importProgress.set(jobId, {
        status: 'PENDING',
        progress: 0,
        startedAt: new Date(),
        results: {
          total: 0,
          imported: 0,
          skipped: 0,
          errors: []
        }
      });
      
      // Crear buffer de datos para pasarlo a través de la cola
      const fileBuffer = {
        buffer: csvFile.buffer.toString('base64'),
        originalname: csvFile.originalname,
        mimetype: csvFile.mimetype,
      };
      
      // Añadir el trabajo a la cola
      await this.importQueue.add(
        'import-bottles',
        {
          fileData: fileBuffer,
          superAdminId,
          jobId
        },
        {
          jobId,
          attempts: 2,
          removeOnComplete: true,
          removeOnFail: false,
        }
      );
      
      this.logger.log(`Importación CSV encolada con ID: ${jobId}`);
      
      return {
        success: true,
        message: 'Importación iniciada en segundo plano',
        jobId,
        status: 'PENDING'
      };
    } catch (error) {
      this.logger.error(`Error al encolar importación: ${error.message}`);
      throw error;
    }
  }
  
  /**
   * Obtener estado de una importación
   */
  async getImportStatus(jobId: string) {
    try {
      // Intentar obtener del mapa en memoria
      const progressData = this.importProgress.get(jobId);
      
      if (!progressData) {
        // Si no está en memoria, intentar obtener de Bull
        const job = await this.importQueue.getJob(jobId);
        if (!job) {
          return { status: 'not_found', message: 'Import not found' };
        }
        
        const state = await job.getState();
        return {
          status: state,
          progress: 0,
          message: 'Waiting to start'
        };
      }
      
      // Create a copy to avoid modifying the original data
      const responseData = {...progressData};
      
      // If there are errors, replace the detailed list with just a count
      if (responseData.results && responseData.results.errors && responseData.results.errors.length > 0) {
        const errorCount = responseData.results.errors.length;
        
        // Store original error details for logging but don't send them to client
        const errorSummary = `${errorCount} bottles failed to import (already exist or had validation errors)`;
        
        // Replace the detailed errors with just the count summary
        responseData.results.errors = [errorSummary];
      }
      
      return responseData;
    } catch (error) {
      this.logger.error(`Error getting import status: ${error.message}`);
      return { status: 'error', message: error.message };
    }
  }
  
  /**
   * Actualizar el progreso de una importación (usado por el procesador)
   */
  updateImportProgress(jobId: string, data: any) {
    if (this.importProgress.has(jobId)) {
      const current = this.importProgress.get(jobId);
      this.importProgress.set(jobId, { ...current, ...data });
    }
  }

  /**
   * Método principal de procesamiento que será llamado por el procesador
   */
  async processImportFromCsv(fileData: any, superAdminId: number, jobId: string) {
    const results = {
      total: 0,
      imported: 0,
      skipped: 0,
      errors: [] as string[],
      importedBottles: [] as any[],
    };
    
    try {
      this.updateImportProgress(jobId, { status: 'PROCESSING' });
      
      const buffer = Buffer.from(fileData.buffer, 'base64');
      
      // Usar el mismo código que antes para procesar el CSV
      const csv = require('fast-csv');
      const rows: CsvBottleRow[] = [];
      
      // Convertir el buffer a stream para csv-parser
      const { Readable } = require('stream');
      const bufferStream = new Readable();
      bufferStream.push(buffer);
      bufferStream.push(null);
      
      // Procesar el CSV y cargar todas las filas
      await new Promise<void>((resolve, reject) => {
        bufferStream.pipe(
          csv.parse({ headers: true, ignoreEmpty: true })
            .on('error', (error: Error) => {
              this.logger.error(`Error parsing CSV: ${error.message}`);
              reject(error);
            })
            .on('data', (row: CsvBottleRow) => {
              rows.push(row);
            })
            .on('end', () => {
              resolve();
            })
        );
      });
      
      results.total = rows.length;
      this.updateImportProgress(jobId, { 
        results: { ...results },
        progress: 5 // 5% después de cargar el CSV
      });
      
      if (rows.length === 0) {
        this.updateImportProgress(jobId, {
          status: 'COMPLETED',
          progress: 100,
          completedAt: new Date(),
          results,
          message: 'The CSV file contains no data'
        });
        return results;
      }
      
      // Procesar cada fila secuencialmente con actualización de progreso
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const progress = Math.round(5 + (i / rows.length * 95)); // 5-100%
        
        try {
          // Validación básica
          if (!row['UPC/EAN'] || !row['Name']) {
            results.errors.push(`Row ${i+1}: UPC/EAN and Name are required`);
            results.skipped++;
            continue;
          }
          
          // Verificar existencia previa
          const existingBottle = await this.prisma.bottle.findFirst({
            where: { 
              OR: [
                { barcode: row['UPC/EAN'] },
                { 
                  AND: [
                    { name: row['Name'] },
                    { brand: row['Brand'] || '' }
                  ]
                }
              ]
            },
          });
          
          if (existingBottle) {
            results.skipped++;
            results.errors.push(`Bottle "${row['Name']}" with UPC ${row['UPC/EAN']} already exists (ID: ${existingBottle.id})`);
            continue;
          }
          
          // Crear botella (reutilizando tu código de mapeo)
          const category = this.mapCategoryFromCsv(row['Category']);
          const type = this.mapTypeFromCsv(row['Type'], row['Category']);
          const color = this.mapColorFromCsv(row['Color'] || row['Category']);
          const volume = this.parseVolume(row['Volume(ml)'] || row['Volume']);
          const height = this.parseHeight(row['Height (cm)']);
          const retailPrice = this.parsePrice(row['Retail Price']);
          const cost = this.parsePrice(row['Cost']) || 0;
          
          // Fecha de producción
          let productionDate: Date | null = new Date();
          if (row['Production Date']) {
            try {
              productionDate = new Date(row['Production Date']);
              if (isNaN(productionDate.getTime())) productionDate = new Date();
            } catch (e) {
              productionDate = new Date();
            }
          }
          
          // Crear botella en la base de datos
          const newBottle = await this.prisma.bottle.create({
            data: {
              name: row['Name'].trim(),
              barcode: row['UPC/EAN'].trim(),
              QRCode: `${row['UPC/EAN'].trim()}`,
              brand: (row['Brand'] || '').trim(),
              category: category,
              type: type,
              color: color,
              milliliters: volume,
              height: height,
              countryOfOrigin: (row['Country of Origin'] || '').trim(),
              manufacture: (row['Manufacture'] || '').trim(),
              photo: (row['Image URL'] || '').trim(),
              cost: cost ? Math.round(cost) : null,
              container: (row['Container'] || '').trim(),
              retailPrice: retailPrice ? Math.round(retailPrice) : null,
              productionDate: productionDate,
              id_super: superAdminId,
            },
          });
          
          // Actualizar QRCode con ID
          await this.prisma.bottle.update({
            where: { id: newBottle.id },
            data: { QRCode: `${newBottle.id}` },
          });
          
          results.imported++;
          results.importedBottles.push({
            id: newBottle.id,
            name: newBottle.name,
            barcode: newBottle.barcode,
          });
        } catch (error) {
          this.logger.error(`Error importing row ${i+1}: ${error.message}`);
          results.errors.push(`Error in row ${i+1}: ${error.message}`);
          results.skipped++;
        }
        
        // Actualizar progreso
        this.updateImportProgress(jobId, {
          progress,
          results: { ...results }
        });
      }
      
      // Crear notificación de resumen (modificado para agrupar y usar inglés)
      if (results.total > 0) {
        // Create a single notification instead of multiple
        let notificationMessage = '';
        
        if (results.imported > 0) {
          notificationMessage = ` ${results.total} new bottles created`;
        }
        
        await this.notificationService.create({
          message: notificationMessage,
          status: StatusNotification.UNREAD,
          id_super: superAdminId
        });
      }
      
      // Finalizar importación
      this.updateImportProgress(jobId, {
        status: 'COMPLETED',
        progress: 100,
        completedAt: new Date(),
        message: this.getResultMessage(results),
      });
      
      // Mantener los resultados por 30 minutos
      setTimeout(() => {
        this.importProgress.delete(jobId);
      }, 30 * 60 * 1000);
      
      return results;
    } catch (error) {
      this.updateImportProgress(jobId, {
        status: 'FAILED',
        error: error.message,
        completedAt: new Date()
      });
      
      this.logger.error(`Error in CSV import: ${error.message}`);
      throw error;
    }
  }
  
  /**
   * Genera mensaje apropiado según resultados
   */
  private getResultMessage(results: any): string {
    if (results.imported === 0 && results.skipped > 0) {
      return `No bottles imported: all ${results.skipped} bottles in the file already exist`;
    } else if (results.imported > 0 && results.skipped > 0) {
      return `Partial import: ${results.imported} of ${results.total} bottles imported, ${results.skipped} already existed`;
    } else if (results.imported > 0 && results.skipped === 0) {
      return `Successful import: ${results.imported} bottles correctly imported`;
    } else {
      return `No valid bottles found to import`;
    }
  }

  // Mantener los métodos auxiliares existentes
  private normalizeToken(s?: string): string {
    if (!s) return '';
    return s
      .trim()
      .toUpperCase()
      .normalize('NFKD') // eliminar acentos cuando sea posible
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  private mapCategoryFromCsv(category?: string): CategoryBottle | null {
    if (!category) return null;
    
    const normalizedCategory = category.toLowerCase().trim();
    
    // Mapeo de categorías comunes que podrían venir en el CSV
    const categoryMap: Record<string, CategoryBottle> = {
      'wine': CategoryBottle.WINE,
      'whiskey': CategoryBottle.WHISKEY,
      'whisky': CategoryBottle.WHISKY,
      'vodka': CategoryBottle.VODKA,
      'rum': CategoryBottle.RUM,
      'tequila': CategoryBottle.TEQUILA,
      'mezcal': CategoryBottle.MEZCAL,
      'gin': CategoryBottle.GIN,
      'beer': CategoryBottle.BEER,
      'brandy': CategoryBottle.BRANDY,
      'cognac': CategoryBottle.COGNAC,
      'cider': CategoryBottle.CIDER,
      'sake': CategoryBottle.SAKE,
      'bourbon': CategoryBottle.BOURBON,
      'aguardiente': CategoryBottle.AGUARDIENTE,
      'liqueur': CategoryBottle.LIQUEUR,
    };
    
    // Intentar obtener del mapa directo
    if (categoryMap[normalizedCategory]) {
      return categoryMap[normalizedCategory];
    }
    
    // Si no está en el mapa, buscar coincidencias parciales
    for (const [key, value] of Object.entries(categoryMap)) {
      if (normalizedCategory.includes(key)) {
        return value;
      }
    }
    
    // Si no hay coincidencia, convertir a token y verificar si es válido
    const token = this.normalizeToken(category);
    try {
      // Comprobar si el token es un valor válido del enum
      if (this.validCategoriesAdmin.has(token as CategoryBottle)) {
        return token as CategoryBottle;
      }
    } catch (e) {
      // Si no es válido, ignorar el error
    }
    
    // Si todo falla, retornar null (será procesado como null en la BD)
    return null;
  }

  private mapTypeFromCsv(csvType?: string, category?: string): TypeBottle | null {
    // Si viene explícitamente el tipo, procesarlo primero
    if (csvType) {
      const token = this.normalizeToken(csvType);
      try {
        if (this.validTypesAdmin.has(token as TypeBottle)) {
          return token as TypeBottle;
        }
      } catch (e) {
        // Ignorar si no es válido
      }
    }
    
    // Si no hay tipo explícito, intentar inferir del campo categoría
    if (!category) return null;
    
    const normalizedCategory = category.toLowerCase().trim();
    
    // Mapeo básico de tipos basado en categoría
    if (normalizedCategory.includes('wine')) {
      if (normalizedCategory.includes('red')) return TypeBottle.RED_WINE;
      if (normalizedCategory.includes('white')) return TypeBottle.WHITE;
      if (normalizedCategory.includes('rose') || normalizedCategory.includes('rosé')) return TypeBottle.ROSÉ;
      if (normalizedCategory.includes('sparkling')) return TypeBottle.SPARKLING;
      return TypeBottle.RED_WINE; // Default para vinos
    }
    
    if (normalizedCategory.includes('beer')) {
      if (normalizedCategory.includes('dark') || normalizedCategory.includes('stout')) return TypeBottle.DARK_BEER;
      if (normalizedCategory.includes('craft')) return TypeBottle.CRAFT;
      return TypeBottle.LIGHT; // Default para cervezas
    }
    
    // Mapeo genérico para otros tipos de licores
    const typeMap: Record<string, TypeBottle> = {
      'vodka': TypeBottle.CLEAR,
      'gin': TypeBottle.CLEAR,
      'tequila': TypeBottle.GOLD,
      'rum': TypeBottle.GOLD,
      'whiskey': TypeBottle.GOLD,
      'whisky': TypeBottle.GOLD,
      'brandy': TypeBottle.GOLD,
      'cognac': TypeBottle.GOLD,
      'bourbon': TypeBottle.AGED,
      'mezcal': TypeBottle.GOLD,
      'añejo': TypeBottle.AGED,
      'anejo': TypeBottle.AGED,
      'reposado': TypeBottle.GOLD,
      'blanco': TypeBottle.CLEAR,
      'white': TypeBottle.CLEAR,
    };
    
    for (const [key, value] of Object.entries(typeMap)) {
      if (normalizedCategory.includes(key)) {
        return value;
      }
    }
    
    // Default seguro
    return TypeBottle.NATURAL;
  }

  private mapColorFromCsv(csvColor?: string): Color | null {
    if (!csvColor) return null;
    
    const normalizedColor = csvColor.toLowerCase().trim();
    
    if (normalizedColor.includes('white') || normalizedColor.includes('blanco') || normalizedColor === 'w') {
      return Color.WHITE;
    }
    
    // Default para la mayoría de botellas
    return Color.BLACK;
  }

  private parsePrice(price?: string | number): number | null {
    if (price === undefined || price === null) return null;
    
    // Si ya es número, retornarlo
    if (typeof price === 'number') return price;
    
    let cleanPrice = price.toString().trim();
    
    // Quitar símbolos de moneda y separadores de miles
    cleanPrice = cleanPrice.replace(/[$€£¥]/g, ''); // Eliminar símbolos monetarios comunes
    
    // Manejar diferentes formatos de separación decimal
    if (cleanPrice.includes(',') && cleanPrice.includes('.')) {
      // Formato tipo 1,234.56
      if (cleanPrice.lastIndexOf('.') > cleanPrice.lastIndexOf(',')) {
        cleanPrice = cleanPrice.replace(/,/g, '');
      } 
      // Formato tipo 1.234,56
      else {
        cleanPrice = cleanPrice.replace(/\./g, '').replace(',', '.');
      }
    } else if (cleanPrice.includes(',')) {
      // Asumir que la coma es un separador decimal si está cerca del final
      const commaPos = cleanPrice.lastIndexOf(',');
      if (cleanPrice.length - commaPos <= 3) {
        cleanPrice = cleanPrice.replace(',', '.');
      } else {
        cleanPrice = cleanPrice.replace(',', '');
      }
    }
    
    const result = parseFloat(cleanPrice);
    return isNaN(result) ? 0 : result;
  }

  private parseVolume(volume?: string): number | null {
    if (!volume) return null;
    
    // Limpiar el string, mantener solo dígitos y punto decimal
    const cleanedVolume = volume.replace(/[^\d.]/g, '');
    const result = parseFloat(cleanedVolume);
    
    return isNaN(result) ? null : result;
  }

  private parseHeight(height?: string): number | null {
    if (!height) return null;
    
    // Limpiar el string, mantener solo dígitos
    const cleanedHeight = height.replace(/[^\d]/g, '');
    const result = parseInt(cleanedHeight, 10);
    
    return isNaN(result) ? null : result;
  }
}