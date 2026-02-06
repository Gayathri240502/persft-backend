import { registerDecorator, ValidationOptions, ValidationArguments } from 'class-validator';

/**
 * Validates that a base64 string is not larger than the specified size in kilobytes
 * @param maxSizeKb Maximum size in kilobytes
 * @param validationOptions Validation options
 */
export function IsBase64SizeValid(maxSizeKb: number, validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isBase64SizeValid',
      target: object.constructor,
      propertyName: propertyName,
      constraints: [maxSizeKb],
      options: validationOptions,
      validator: {
        validate(value: any, args: ValidationArguments) {
          if (!value || typeof value !== 'string') {
            return true; // Skip validation if value is not provided (for optional fields)
          }

          // Check if it's a base64 string
          if (!value.startsWith('data:')) {
            return true; // Not a base64 string, skip validation
          }

          // Calculate size in KB
          // For base64 strings, each character represents 6 bits, so 4 characters = 3 bytes
          // We remove the data URL prefix (e.g., "data:image/jpeg;base64,")
          const base64Data = value.split(',')[1];
          if (!base64Data) return true;

          const sizeInBytes = (base64Data.length * 3) / 4;
          const sizeInKb = sizeInBytes / 1024;

          return sizeInKb <= maxSizeKb;
        },
        defaultMessage(args: ValidationArguments) {
          const [maxSizeKb] = args.constraints;
          return `The ${args.property} base64 string exceeds the maximum size of ${maxSizeKb}KB`;
        },
      },
    });
  };
}
