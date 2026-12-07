import { z } from 'zod';

export const listUniversitiesSchema = z.object({
  q: z.string().trim().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

export const createUniversitySchema = z.object({
  name: z.string().trim().min(1, 'University name is required').max(255),
  address: z.string().trim().max(255).optional().default(''),
  description: z.string().trim().optional().default('')
});

export const updateUniversitySchema = z
  .object({
    name: z.string().trim().min(1, 'University name is required').max(255).optional(),
    address: z.string().trim().max(255).optional(),
    description: z.string().trim().optional()
  })
  .refine(value => Object.keys(value).length > 0, {
    message: 'At least one field must be provided'
  });

export type ListUniversitiesInput = z.infer<typeof listUniversitiesSchema>;
export type CreateUniversityInput = z.infer<typeof createUniversitySchema>;
export type UpdateUniversityInput = z.infer<typeof updateUniversitySchema>;
