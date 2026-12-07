import { z } from 'zod';

export const listLecturersSchema = z.object({
  q: z.string().trim().optional(),
  universityId: z.string().uuid().optional(),
  sort: z.enum(['name', 'rating', 'reviewed', 'easiest', 'hardest']).default('name'),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

export const createLecturerSchema = z.object({
  name: z.string().trim().min(1, 'Lecturer name is required').max(255),
  department: z.string().trim().min(1, 'Department is required').max(160),
  universityId: z.string().uuid('University is required')
});

export const updateLecturerSchema = z
  .object({
    name: z.string().trim().min(1, 'Lecturer name is required').max(255).optional(),
    department: z.string().trim().min(1, 'Department is required').max(160).optional(),
    universityId: z.string().uuid('University is required').optional()
  })
  .refine(value => Object.values(value).some(item => item !== undefined), {
    message: 'At least one field must be provided'
  });

export const compareLecturersSchema = z
  .object({
    professorAId: z.string().uuid('Professor A is required'),
    professorBId: z.string().uuid('Professor B is required'),
    goals: z.array(z.enum(['HIGH_GRADE', 'DEEP_KNOWLEDGE', 'EASY_PASS'])).default([]),
    courseCode: z.string().trim().max(40).optional().default(''),
    workload: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    styles: z.array(z.enum(['STRICT', 'RELAXED', 'FUNNY'])).default([]),
    priorities: z.array(z.enum(['FINAL_EXAM', 'PROCESS', 'ATTENDANCE'])).default([]),
    notes: z.string().trim().max(1000).optional().default('')
  })
  .refine((value) => value.professorAId !== value.professorBId, {
    message: 'Please choose two different lecturers',
    path: ['professorBId']
  });

export type ListLecturersInput = z.infer<typeof listLecturersSchema>;
export type CreateLecturerInput = z.infer<typeof createLecturerSchema>;
export type UpdateLecturerInput = z.infer<typeof updateLecturerSchema>;
export type CompareLecturersInput = z.infer<typeof compareLecturersSchema>;
