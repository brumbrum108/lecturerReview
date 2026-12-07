import type { AddRequest } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import type {
  CreateAddRequestInput,
  ListAddRequestsInput,
  UpdateAddRequestStatusInput
} from '../validators/add-request.validator.js';
import { conflict, notFound } from '../utils/errors.js';
import { lecturerService } from './lecturer.service.js';
import { universityService } from './university.service.js';

// Shape trả ra frontend/admin, không expose raw Prisma model trực tiếp.
export type PublicAddRequest = {
  id: string;
  type: string;
  status: string;
  requesterName: string;
  requesterContact: string;
  universityName: string;
  universityId: string | null;
  address: string;
  description: string;
  lecturerName: string;
  department: string;
  note: string;
  createdEntityId: string | null;
  createdAt: Date;
  updatedAt: Date;
  reviewedAt: Date | null;
};

// Chuẩn hóa response để frontend dùng cùng một format.
const toPublicAddRequest = (request: AddRequest): PublicAddRequest => ({
  id: request.id,
  type: request.type,
  status: request.status,
  requesterName: request.requesterName,
  requesterContact: request.requesterContact,
  universityName: request.universityName,
  universityId: request.universityId,
  address: request.address,
  description: request.description,
  lecturerName: request.lecturerName,
  department: request.department,
  note: request.note,
  createdEntityId: request.createdEntityId,
  createdAt: request.createdAt,
  updatedAt: request.updatedAt,
  reviewedAt: request.reviewedAt
});

export const addRequestService = {
  async create(input: CreateAddRequestInput, requesterUserId?: string) {
    // Lưu thêm tên trường để admin đọc request professor dễ hơn.
    const universityName = input.type === 'LECTURER' && input.universityId
      ? (await prisma.university.findFirst({
        where: { id: input.universityId, deletedAt: null },
        select: { name: true }
      }))?.name ?? input.universityName
      : input.universityName;

    // Tạo request ở trạng thái PENDING, admin sẽ xử lý sau.
    const request = await prisma.addRequest.create({
      data: {
        type: input.type,
        requesterUserId,
        requesterName: input.requesterName,
        requesterContact: input.requesterContact,
        universityName,
        universityId: input.universityId,
        address: input.address,
        description: input.description,
        lecturerName: input.lecturerName,
        department: input.department,
        note: input.note
      }
    });

    return { request: toPublicAddRequest(request) };
  },

  async list(input: ListAddRequestsInput) {
    // Admin queue, có thể lọc theo trạng thái hoặc loại request.
    const where = {
      status: input.status,
      type: input.type
    };
    // Phân trang queue để sau này nhiều request vẫn không trả về quá lớn.
    const skip = (input.page - 1) * input.limit;
    const [items, total] = await Promise.all([
      prisma.addRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: input.limit
      }),
      prisma.addRequest.count({ where })
    ]);

    return {
      items: items.map(toPublicAddRequest),
      total,
      page: input.page,
      limit: input.limit
    };
  },

  async updateStatus(id: string, input: UpdateAddRequestStatusInput) {
    // Chỉ request còn pending mới được duyệt/từ chối.
    const request = await prisma.addRequest.findUnique({ where: { id } });

    if (!request) {
      throw notFound('ADD_REQUEST_NOT_FOUND', 'Add request not found');
    }

    if (request.status !== 'PENDING') {
      throw conflict('ADD_REQUEST_ALREADY_REVIEWED', 'This request has already been reviewed');
    }

    if (input.status === 'REJECTED') {
      // Reject chỉ đổi trạng thái, không tạo catalog record.
      const updated = await prisma.addRequest.update({
        where: { id },
        data: { status: 'REJECTED', reviewedAt: new Date() }
      });
      return { request: toPublicAddRequest(updated) };
    }

    // Approve thì tạo record thật trong catalog.
    if (request.type === 'LECTURER' && !request.universityId) {
      throw conflict('ADD_REQUEST_MISSING_UNIVERSITY', 'Lecturer requests must reference a university');
    }

    const createdEntity = request.type === 'UNIVERSITY'
      ? await universityService.create({
        name: request.universityName,
        address: request.address,
        description: request.description || request.note
      })
      : await lecturerService.create({
        name: request.lecturerName,
        department: request.department,
        universityId: request.universityId ?? ''
      });

    // Lưu id record vừa tạo để admin biết request này đã sinh ra entry nào.
    const createdEntityId = 'university' in createdEntity
      ? createdEntity.university.id
      : createdEntity.lecturer.id;

    // Đánh dấu request đã duyệt sau khi tạo catalog thành công.
    const updated = await prisma.addRequest.update({
      where: { id },
      data: { status: 'APPROVED', createdEntityId, reviewedAt: new Date() }
    });

    return { request: toPublicAddRequest(updated) };
  }
};
