import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env tu thu muc backend de local/dev khong phu thuoc vao cwd khi chay lenh.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Tat ca bien moi truong di qua Zod de fail fast khi app khoi dong sai config.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODERATION_MODEL: z.string().default('gemini-2.5-flash'),
  GEMINI_COMPARE_MODEL: z.string().default('gemini-2.5-flash'),
  MODERATION_MEDIUM_THRESHOLD: z.coerce.number().min(0).max(1).default(0.5),
  MODERATION_HIGH_THRESHOLD: z.coerce.number().min(0).max(1).default(0.85)
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  // Giu loi dang JSON de developer nhin ro field nao dang thieu hoac sai kieu.
  const formatted = result.error.flatten().fieldErrors;
  throw new Error(`Invalid environment variables: ${JSON.stringify(formatted)}`);
}

export const env = result.data;
