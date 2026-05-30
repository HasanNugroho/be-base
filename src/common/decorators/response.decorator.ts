import { applyDecorators, Type } from '@nestjs/common';
import { ApiResponse, getSchemaPath, ApiExtraModels } from '@nestjs/swagger';
import { PaginationMeta } from '../interfaces/response.interface';

const baseSchema = (statusCode: number, message: string, success: boolean) => ({
  properties: {
    success: { type: 'boolean', example: success },
    data: {},
    meta: {
      type: 'object',
      properties: {
        message: { type: 'string', example: message },
        timestamp: { type: 'string', example: new Date().toISOString() },
        pagination: { type: 'null', example: null },
      },
    },
  },
});

/**
 * Decorator for single object responses
 */
export const ApiHttpResponse = <TModel extends Type<any>>(
  statusCode: number = 200,
  message: string = 'Success',
  model?: TModel,
) => {
  const dataSchema = model
    ? { $ref: getSchemaPath(model) }
    : { type: 'null', example: null };

  return applyDecorators(
    model ? ApiExtraModels(model) : ApiExtraModels(),
    ApiResponse({
      status: statusCode,
      schema: {
        properties: {
          success: { type: 'boolean', example: true },
          data: dataSchema,
          meta: {
            type: 'object',
            properties: {
              message: { type: 'string', example: message },
              timestamp: { type: 'string', example: new Date().toISOString() },
              pagination: { type: 'null', example: null },
            },
          },
        },
      },
    }),
  );
};

/**
 * Decorator for array responses
 */
export const ApiHttpArrayResponse = <TModel extends Type<any>>(
  statusCode: number = 200,
  message: string = 'Success',
  model: TModel,
) => {
  return applyDecorators(
    ApiExtraModels(model),
    ApiResponse({
      status: statusCode,
      schema: {
        properties: {
          success: { type: 'boolean', example: true },
          data: {
            type: 'array',
            items: { $ref: getSchemaPath(model) },
          },
          meta: {
            type: 'object',
            properties: {
              message: { type: 'string', example: message },
              timestamp: { type: 'string', example: new Date().toISOString() },
              pagination: { type: 'null', example: null },
            },
          },
        },
      },
    }),
  );
};

/**
 * Decorator for paginated responses
 */
export const ApiHttpPaginatedResponse = <TModel extends Type<any>>(
  statusCode: number = 200,
  message: string = 'Success',
  model?: TModel,
) => {
  const dataSchema = model
    ? { type: 'array', items: { $ref: getSchemaPath(model) } }
    : { type: 'null', example: null };

  return applyDecorators(
    ApiExtraModels(PaginationMeta, ...(model ? [model] : [])),
    ApiResponse({
      status: statusCode,
      schema: {
        properties: {
          success: { type: 'boolean', example: true },
          data: dataSchema,
          meta: {
            type: 'object',
            properties: {
              message: { type: 'string', example: message },
              timestamp: { type: 'string', example: new Date().toISOString() },
              pagination: {
                oneOf: [
                  { $ref: getSchemaPath(PaginationMeta) },
                  { type: 'null', example: null },
                ],
              },
            },
          },
        },
      },
    }),
  );
};

/**
 * Decorator for error responses
 */
export const ApiHttpErrorResponse = (
  statusCode: number = 400,
  message: string = 'Error',
) => {
  return ApiResponse({
    status: statusCode,
    schema: {
      properties: {
        success: { type: 'boolean', example: false },
        data: { type: 'null', example: null },
        meta: {
          type: 'object',
          properties: {
            message: { type: 'string', example: message },
            timestamp: { type: 'string', example: new Date().toISOString() },
            pagination: { type: 'null', example: null },
          },
        },
      },
    },
  });
};