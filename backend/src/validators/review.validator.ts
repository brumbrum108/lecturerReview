import { z } from 'zod';

const semesterOptions = ['Học kỳ 1', 'Học kỳ 2', 'Học kỳ hè'] as const;
const optionalNumericGrade = z.string()
  .trim()
  .max(40)
  .optional()
  .refine((value) => !value || /^\d+(\.\d{1,2})?$/.test(value), 'Grade must be a number')
  .refine((value) => !value || Number(value) >= 0, 'Grade must be at least 0')
  .refine((value) => !value || Number(value) <= 10, 'Grade must be 10 or lower');

export const createReviewSchema = z.object({
  professorId: z.string().uuid(),
  universityId: z.string().uuid(),
  courseCode: z.string().trim().min(2).max(40),
  semester: z.enum(semesterOptions),
  rating: z.number().int().min(1).max(5),
  difficulty: z.number().int().min(1).max(5),
  wouldTakeAgain: z.enum(['Yes', 'No']),
  attendance: z.enum(['Mandatory', 'Optional', 'Not required']),
  textbook: z.enum(['Required', 'Recommended', 'Not used']),
  grade: optionalNumericGrade,
  content: z.string().trim().min(10),
  tags: z.array(z.string().trim().min(1)).min(1),
  deviceId: z.string().trim().min(16).max(2000)
});

export const updateAnonymousReviewSchema = z.object({
  content: z.string().trim().min(10).max(10000)
});

export const listCourseSuggestionsSchema = z.object({
  q: z.string().trim().optional().default(''),
  limit: z.coerce.number().int().positive().max(20).default(8)
});

export const listReviewsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(20).default(5),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  sort: z.enum(['newest', 'highest', 'lowest', 'liked']).default('newest')
});

export const listRecentReviewsSchema = z.object({
  limit: z.coerce.number().int().positive().max(20).default(8)
});

export const voteReviewSchema = z.object({
  value: z.union([z.literal(1), z.literal(-1)])
});

export const reportReviewSchema = z.object({
  reason: z.string().trim().min(10).max(1000)
});

export const updateReviewReportStatusSchema = z.object({
  status: z.enum(['PENDING', 'IN_REVIEW', 'RESOLVED'])
});

export const updateReviewModerationStatusSchema = z.object({
  status: z.enum(['PUBLISHED', 'PENDING', 'REJECTED'])
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateAnonymousReviewInput = z.infer<typeof updateAnonymousReviewSchema>;
export type ListCourseSuggestionsInput = z.infer<typeof listCourseSuggestionsSchema>;
export type ListReviewsInput = z.infer<typeof listReviewsSchema>;
export type ListRecentReviewsInput = z.infer<typeof listRecentReviewsSchema>;
export type VoteReviewInput = z.infer<typeof voteReviewSchema>;
export type ReportReviewInput = z.infer<typeof reportReviewSchema>;
export type UpdateReviewReportStatusInput = z.infer<typeof updateReviewReportStatusSchema>;
export type UpdateReviewModerationStatusInput = z.infer<typeof updateReviewModerationStatusSchema>;
