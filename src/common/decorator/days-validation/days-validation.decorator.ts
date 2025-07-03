import { registerDecorator, ValidationOptions, ValidationArguments } from 'class-validator';

export function IsValidDays(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isValidDays',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any, args: ValidationArguments) {
          if (!value || typeof value !== 'string') {
            return false;
          }

          const validDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
          const daysArray = value.split(',').map(day => day.trim().toLowerCase());
          
          return daysArray.every(day => validDays.includes(day));
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must contain valid day names separated by commas (monday, tuesday, etc.)`;
        },
      },
    });
  };
}