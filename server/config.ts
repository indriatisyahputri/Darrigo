import path from 'node:path';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DB_PATH: z.string().default(path.resolve(process.cwd(), 'data', 'rencanalibur.sqlite')),
  ALLOWED_ORIGINS: z
    .string()
    .default('http://localhost:5173,http://127.0.0.1:5173,http://localhost:3001,http://127.0.0.1:3001'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error(
    JSON.stringify({
      level: 'error',
      event: 'config_validation_failed',
      issues: parsed.error.flatten(),
    }),
  );
  process.exit(1);
}

export const config = {
  port: parsed.data.PORT,
  nodeEnv: parsed.data.NODE_ENV,
  dbPath: parsed.data.DB_PATH,
  allowedOrigins: parsed.data.ALLOWED_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  isProd: parsed.data.NODE_ENV === 'production',
};
