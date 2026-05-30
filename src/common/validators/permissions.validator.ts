import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';
import permissionsData from '../constants/permissions.json';

const VALID_PERMISSIONS = new Set(permissionsData.all);

export function IsValidPermissions(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isValidPermissions',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any, _args: ValidationArguments) {
          if (!Array.isArray(value)) {
            return false;
          }
          return value.every(
            (permission) =>
              typeof permission === 'string' &&
              /^[a-z_]+:[a-z_]+$/.test(permission) &&
              VALID_PERMISSIONS.has(permission),
          );
        },
        defaultMessage(args: ValidationArguments) {
          const value = args.value as string[];
          const invalid = value.filter(
            (p) => typeof p !== 'string' || !VALID_PERMISSIONS.has(p),
          );
          return `Invalid permissions: ${invalid.join(', ')}. Allowed permissions: ${permissionsData.all.join(', ')}`;
        },
      },
    });
  };
}
