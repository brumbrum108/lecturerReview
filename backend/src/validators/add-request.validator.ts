import { z } from 'zod';

export const addRequestTypeSchema = z.enum(['UNIVERSITY', 'LECTURER']);
export const addRequestStatusSchema = z.enum(['PENDING', 'APPROVED', 'REJECTED']);

// Query cho admin xem queue request.
export const listAddRequestsSchema = z.object({
  status: addRequestStatusSchema.optional(),
  type: addRequestTypeSchema.optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20)
});

// User gửi request, mỗi loại request có field bắt buộc riêng.
export const createAddRequestSchema = z
  .object({
    // type quyết định các field nào là bắt buộc.
    type: addRequestTypeSchema,
    // Hai field này hiện UI đã bỏ, vẫn giữ optional để tương thích API.
    requesterName: z.string().trim().max(120).optional().default(''),
    requesterContact: z.string().trim().max(255).optional().default(''),
    // universityName dùng cho request thêm trường, hoặc label phụ cho professor request.
    universityName: z.string().trim().max(255).optional().default(''),
    // universityId bắt buộc khi request thêm professor.
    universityId: z.string().uuid().optional(),
    address: z.string().trim().max(255).optional().default(''),
    description: z.string().trim().max(2000).optional().default(''),
    // lecturerName/department chỉ dùng cho professor request.
    lecturerName: z.string().trim().max(255).optional().default(''),
    department: z.string().trim().max(160).optional().default(''),
    // Note để admin đọc thêm khi duyệt.
    note: z.string().trim().max(2000).optional().default('')
  })
  .superRefine((value, ctx) => {
    // Request thêm trường chỉ cần tên trường.
    if (value.type === 'UNIVERSITY' && !value.universityName.trim()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['universityName'], message: 'University name is required' });
    }

    // Request thêm professor phải gắn vào một trường có sẵn.
    if (value.type === 'LECTURER') {
      if (!value.lecturerName.trim()) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['lecturerName'], message: 'Lecturer name is required' });
      }
      if (!value.department.trim()) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['department'], message: 'Department is required' });
      }
      if (!value.universityId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['universityId'], message: 'University is required' });
      }
    }
  });

export const updateAddRequestStatusSchema = z.object({
  // Admin chỉ được chuyển pending sang approved hoặc rejected.
  status: z.enum(['APPROVED', 'REJECTED'])
});

export type ListAddRequestsInput = z.infer<typeof listAddRequestsSchema>;
export type CreateAddRequestInput = z.infer<typeof createAddRequestSchema>;
export type UpdateAddRequestStatusInput = z.infer<typeof updateAddRequestStatusSchema>;
