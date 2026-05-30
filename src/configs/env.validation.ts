import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test', 'provision')
    .default('development'),
  PORT: Joi.number().default(3000),

  // Database
  DB_URL: Joi.string().required(),
  
  // Redis
  REDIS_URL: Joi.string().required(),

  // JWT
  JWT_SECRET: Joi.string().required(),
  JWT_EXPIRES_IN: Joi.string().default('1d'),

  // Resilience defaults (optional but good to validate if provided)
  CIRCUIT_BREAKER_ENABLED: Joi.boolean().default(true),
  RETRY_ENABLED: Joi.boolean().default(true),
});
