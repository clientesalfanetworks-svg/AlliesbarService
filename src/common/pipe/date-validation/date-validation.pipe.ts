import { PipeTransform, Injectable, ArgumentMetadata, BadRequestException } from '@nestjs/common';

@Injectable()
export class DateValidationPipe implements PipeTransform {
  transform(value: any, metadata: ArgumentMetadata) {
    if (!value) return value;

    // If we're processing an object (like a DTO), recursively transform date fields
    if (typeof value === 'object' && !Array.isArray(value) && value !== null) {
      const transformed = { ...value };
      
      // Fields to check for date validation
      const dateFields = ['productionDate', 'date', 'datePayment', 'validityDate'];


      console.log("Value+++++", value);
      
      for (const key of Object.keys(transformed)) {
        if (dateFields.includes(key) && transformed[key]) {
          transformed[key] = this.validateAndTransformDate(transformed[key], key);
        }
      }
      
      return transformed;
    }
    
    return value;
  }

  private validateAndTransformDate(value: any, fieldName: string): Date {
    // If already a Date object, return it
    if (value instanceof Date) return value;
    
    // Handle ISO date strings or YYYY-MM-DD format
    if (typeof value === 'string') {
      // Check if string matches YYYY-MM-DD format
      const dateFormatRegex = /^\d{4}-\d{2}-\d{2}$/;
      
      if (dateFormatRegex.test(value)) {
        // Convert to a proper Date object
        const date = new Date(value);
        
        // Verify it's a valid date (not Invalid Date)
        if (isNaN(date.getTime())) {
          throw new BadRequestException(`Invalid date format for ${fieldName}. Please use YYYY-MM-DD format.`);
        }
        
        return date;
      } else {
        throw new BadRequestException(`Invalid date format for ${fieldName}. Please use YYYY-MM-DD format.`);
      }
    }
    
    throw new BadRequestException(`Invalid date value for ${fieldName}. Please provide a valid date.`);
  }
}