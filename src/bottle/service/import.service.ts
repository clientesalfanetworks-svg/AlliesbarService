import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as csv from 'fast-csv';
import { TenantPrismaService } from 'src/prisma/tenant-prisma.service';
import { NotificationService } from 'src/notification/notification.service';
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

  // Convertir enums a Sets para búsquedas eficientes
  private readonly validCategoriesAdmin = new Set(Object.values(CategoryBottle));
  private readonly validTypesAdmin = new Set(Object.values(TypeBottle));
  private readonly validColors = new Set(Object.values(Color));

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * Normaliza un string para convertirlo en un token enum válido
   */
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

  /**
   * Mapea el valor de categoría del CSV al enum CategoryBottle
   */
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

  /**
   * Mapea el tipo de botella desde CSV a TypeBottle enum
   */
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

  /**
   * Mapea el color desde CSV al enum Color
   */
  private mapColorFromCsv(csvColor?: string): Color | null {
    if (!csvColor) return null;
    
    const normalizedColor = csvColor.toLowerCase().trim();
    
    if (normalizedColor.includes('white') || normalizedColor.includes('blanco') || normalizedColor === 'w') {
      return Color.WHITE;
    }
    
    // Default para la mayoría de botellas
    return Color.BLACK;
  }

  /**
   * Parsea valores monetarios de diferentes formatos a número
   */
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

  /**
   * Parsea valores de volumen a float
   */
  private parseVolume(volume?: string): number | null {
    if (!volume) return null;
    
    // Limpiar el string, mantener solo dígitos y punto decimal
    const cleanedVolume = volume.replace(/[^\d.]/g, '');
    const result = parseFloat(cleanedVolume);
    
    return isNaN(result) ? null : result;
  }

  /**
   * Parsea valores de altura a entero
   */
  private parseHeight(height?: string): number | null {
    if (!height) return null;
    
    // Limpiar el string, mantener solo dígitos
    const cleanedHeight = height.replace(/[^\d]/g, '');
    const result = parseInt(cleanedHeight, 10);
    
    return isNaN(result) ? null : result;
  }

  /**
   * Import bottles from a CSV file
   */
  async importBottlesFromCsv(csvFile: Express.Multer.File, superAdminId: number) {
    const results = {
      total: 0,
      imported: 0,
      skipped: 0,
      errors: [] as string[],
      importedBottles: [] as any[],
    };

    return new Promise<any>((resolve, reject) => {
      const rows: CsvBottleRow[] = []; // Store all rows before processing
      
      // Stream to load all rows first
      this.logger.log(`Starting CSV reading: ${csvFile.originalname}`);
      const csvStream = csv
        .parse({ headers: true, ignoreEmpty: true })
        .on('error', (error) => {
          this.logger.error(`Error parsing CSV: ${error.message}`);
          reject({
            success: false,
            message: `Error processing CSV file: ${error.message}`,
          });
        })
        .on('data', (row: CsvBottleRow) => {
          rows.push(row);
        })
        .on('end', async () => {
          results.total = rows.length;
          this.logger.log(`CSV reading completed. Total rows: ${results.total}`);
          
          // Process each row sequentially
          for (const row of rows) {
            try {
              // Basic validation
              if (!row['UPC/EAN'] || !row['Name']) {
                results.errors.push(`Row: UPC/EAN and Name are required`);
                results.skipped++;
                continue;
              }
              
              // Check if bottle already exists by UPC/barcode or name+brand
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
                results.errors.push(`Bottle "${row['Name']}" with UPC ${row['UPC/EAN']} already exists in database (ID: ${existingBottle.id})`);
                continue;
              }
              
              // Create bottle (same code as before)
              const category = this.mapCategoryFromCsv(row['Category']);
              const type = this.mapTypeFromCsv(row['Type'], row['Category']);
              const color = this.mapColorFromCsv(row['Color'] || row['Category']);
              const volume = this.parseVolume(row['Volume(ml)']);
              const height = this.parseHeight(row['Height (cm)']);
              const retailPrice = this.parsePrice(row['Retail Price']);
              const cost = this.parsePrice(row['Cost']) || 0;
              
              // Production date (use current if not provided)
              let productionDate: Date | null = new Date();
              if (row['Production Date']) {
                try {
                  productionDate = new Date(row['Production Date']);
                  if (isNaN(productionDate.getTime())) productionDate = new Date();
                } catch (e) {
                  productionDate = new Date();
                }
              }
              
              // Create bottle in database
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
              
              // Update QRCode
              await this.prisma.bottle.update({
                where: { id: newBottle.id },
                data: { QRCode: `${newBottle.id}` },
              });
              
              results.imported++;
              results.importedBottles.push({
                id: newBottle.id,
                name: newBottle.name,
                barcode: newBottle.barcode,
                category: newBottle.category,
                type: newBottle.type,
              });
              
              // Create notification
              try {
                await this.notificationService.create({
                  message: `New bottle imported from CSV: ${newBottle.name} (${newBottle.brand || 'No brand'})`,
                  status: StatusNotification.UNREAD,
                  id_super: superAdminId
                });
              } catch (notifError) {
                this.logger.warn(`Could not create notification for imported bottle ID ${newBottle.id}: ${notifError.message}`);
              }
              
            } catch (error) {
              this.logger.error(`Error importing bottle: ${error.message}`);
              results.errors.push(`Error: ${error.message}`);
              results.skipped++;
            }
          }
          
          this.logger.log(`CSV processing completed: ${results.imported} bottles imported, ${results.skipped} skipped`);
          
          try {
            // Create summary notification
            if (results.total > 0) {
              await this.notificationService.create({
                message: results.imported > 0 
                  ? `CSV import completed: ${results.imported} of ${results.total} bottles imported.`
                  : `CSV import with no new bottles: ${results.skipped} bottles already existed in the database.`,
                status: StatusNotification.UNREAD,
                id_super: superAdminId
              });
            }
          } catch (e) {
            this.logger.warn(`Could not create summary notification: ${e.message}`);
          }
          
          // Generate appropriate message based on results
          let resultMessage: string;
          if (results.imported === 0 && results.skipped > 0) {
            resultMessage = `No bottles imported: all ${results.skipped} bottles in the file already exist in the database`;
          } else if (results.imported > 0 && results.skipped > 0) {
            resultMessage = `Partial import: ${results.imported} of ${results.total} bottles imported, ${results.skipped} already existed`;
          } else if (results.imported > 0 && results.skipped === 0) {
            resultMessage = `Successful import: ${results.imported} bottles successfully imported`;
          } else {
            resultMessage = `No valid bottles found to import in the CSV file`;
          }
          
          resolve({
            success: results.imported > 0,
            message: resultMessage,
            ...results,
          });
        });

      // Process file
      const { Readable } = require('stream');
      const bufferStream = new Readable();
      bufferStream.push(csvFile.buffer);
      bufferStream.push(null);
      bufferStream.pipe(csvStream);
    });
  }
}