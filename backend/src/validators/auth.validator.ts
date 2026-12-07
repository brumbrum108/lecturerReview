import { z } from 'zod';

const nicknameRegex = /^[A-Za-z_][A-Za-z0-9_ ]*$/;

export const registerSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(1, 'Nickname is required')
    .max(80, 'Nickname must be at most 80 characters')
    .regex(
      nicknameRegex,
      'Nickname must start with a letter or underscore and contain only letters, numbers, spaces, or underscores'
    ),
  password: z
    .string()
    .min(3, 'Password must be at least 3 characters')
    .max(30, 'Password must be at most 30 characters')
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Identifier is required'),
  password: z.string().min(1, 'Password is required')
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
