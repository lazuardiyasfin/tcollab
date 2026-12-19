import { JwtSignOptions } from '@nestjs/jwt';
import 'dotenv/config';
import { z } from 'zod';

const expiresInSchema = z
  .string()
  .regex(/^\d+(ms|s|m|h|d|w|y)$/, {
    message:
      'Invalid format for expiresIn. Use a number followed by s, m, h, or d (e.g., 15m, 1h, 7d).',
  })
  .transform((val) => val as JwtSignOptions['expiresIn']);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.url(),
  ALLOWED_ORIGIN: z
    .string()
    .transform((val) => val.split(',').map((origin) => origin.trim()).filter(Boolean))
    .pipe(z.array(z.url()).min(1)),
  JWT_ACCESS_SECRET: z.string(),
  JWT_ACCESS_EXPIRES_IN: expiresInSchema.default('15m'),
  JWT_REFRESH_SECRET: z.string(),
  JWT_REFRESH_EXPIRES_IN: expiresInSchema.default('7d'),
  JWT_ACCESS_COOKIE_MAX_AGE: z.coerce.number().default(15 * 60 * 1000),
  JWT_REFRESH_COOKIE_MAX_AGE: z.coerce.number().default(7 * 24 * 60 * 60 * 1000),
  UPLOAD_DIR: z.string().default('./uploads'),
});

export const env = envSchema.parse(process.env);
