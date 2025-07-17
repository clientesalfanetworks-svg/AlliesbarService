export const createBottleSchema = {
    description: 'Create bottle with photo and data',
    schema: {
      type: 'object',
      properties: {
        photo: {
          type: 'string',
          format: 'binary',
          description: 'Bottle photo (required)'
        },
        name: { 
          type: 'string', 
          example: 'Tequila Don Julio',
          description: 'Name of the bottle' 
        },
        type: { 
          type: 'string', 
          example: 'RED_WINE',
          description: 'Type of bottle' 
        },
        category: { 
          type: 'string', 
          example: 'TEQUILA',
          description: 'Category of bottle' 
        },
        brand: { 
          type: 'string', 
          example: 'Don Julio',
          description: 'Brand name' 
        },
        color: { 
          type: 'string', 
          example: 'WHITE',
          description: 'Color of bottle' 
        },
        milliliters: { 
          type: 'number', 
          example: 750,
          description: 'Volume in milliliters' 
        },
        height: { 
          type: 'number', 
          example: 30,
          description: 'Height of bottle' 
        },
        countryOfOrigin: { 
          type: 'string', 
          example: 'Mexico',
          description: 'Country of origin' 
        },
        manufacture: { 
          type: 'string', 
          example: 'Diageo',
          description: 'Manufacturer' 
        },
        cost: { 
          type: 'number', 
          example: 1000,
          description: 'Cost of bottle' 
        },
        retailPrice: {
          type: 'number', 
          example: 1200,
          description: 'Retail price of bottle'
        },
        container: { 
          type: 'string', 
          example: 'Bottle',
          description: 'Container type' 
        },
        productionDate: { 
          type: 'string', 
          format: 'date',
          example: '2023-01-01',
          description: 'Production date (YYYY-MM-DD)' 
        },
        barcode: {
          type: 'string',
          example: '1234567890123',
          description: 'Barcode of the bottle (optional)'
        }
      },
      required: ['photo', 'name', 'type', 'category', 'brand', 'color', 'milliliters', 'height', 'countryOfOrigin', 'manufacture', 'cost', 'container' , 'productionDate', 'retailPrice', 'barcode'],
    },
  }