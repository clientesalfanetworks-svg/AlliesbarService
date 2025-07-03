import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class ExceptionService {
  private readonly logger = new Logger(ExceptionService.name);

  /**
   * Handle Prisma unique constraint violations
   */
  handlePrismaUniqueConstraintError(error: any, fieldValues: Record<string, any> = {}): any {
    if (error.code === 'P2002') {
      const target = error.meta?.target || [];
      
      // Handle barcode unique constraint
      if (target.includes('barcode') || target === 'Bottle_barcode_key' || target === 'barcode') {
        const barcode = fieldValues.barcode || 'proporcionado';
        this.logger.error(`Error: El código de barras ${barcode} ya existe en el sistema`);
        return {
          message: `El código de barras ${barcode} ya existe en el sistema`,
          status: 409, // Conflict
          error: 'Unique constraint violation'
        };
      }
      
      // Handle QRCode unique constraint
      if (target.includes('QRCode') || target === 'Bottle_QRCode_key' || target === 'QRCode') {
        const qrCode = fieldValues.QRCode || 'proporcionado';
        this.logger.error(`Error: El código QR ${qrCode} ya existe en el sistema`);
        return {
          message: `El código QR ${qrCode} ya existe en el sistema`,
          status: 409, // Conflict
          error: 'Unique constraint violation'
        };
      }
      
      // Handle email unique constraint
      if (target.includes('email') || target === 'email') {
        const email = fieldValues.email || 'proporcionado';
        this.logger.error(`Error: El email ${email} ya existe en el sistema`);
        return {
          message: `El email ${email} ya existe en el sistema`,
          status: 409,
          error: 'Unique constraint violation'
        };
      }
      
      // Generic unique constraint error
      this.logger.error(`Error: Violación de restricción única en ${target}`);
      return {
        message: `Ya existe un registro con los mismos datos en el campo único: ${target}`,
        status: 409,
        error: 'Unique constraint violation'
      };
    }
    
    // Not a unique constraint error, return null to indicate it wasn't handled
    return null;
  }
  
  /**
   * Handle general exceptions with consistent logging and formatting
   */
  handleException(error: any, operation: string, entityName: string): any {
    // First try to handle as a Prisma unique constraint error
    const uniqueConstraintError = this.handlePrismaUniqueConstraintError(error);
    if (uniqueConstraintError) {
      return uniqueConstraintError;
    }
    
    // Handle other types of errors
    this.logger.error(`Error durante ${operation} de ${entityName}: ${error.message}`);
    
    // For specific error types, return custom responses
    if (error.name === 'NotFoundError') {
      return {
        message: `${entityName} no encontrado`,
        status: 404,
        error: 'Not Found'
      };
    }

    
    // Default is to rethrow the error
    throw error;
  }
}