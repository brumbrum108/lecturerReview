import type { Prisma, University } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { conflict, notFound } from '../utils/errors.js';
import {
  type CreateUniversityInput,
  type ListUniversitiesInput,
  type UpdateUniversityInput
} from '../validators/university.validator.js';

export type PublicUniversity = {
  id: string;
  name: string;
  address: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
};

const toPublicUniversity = (university: University): PublicUniversity => ({
  id: university.id,
  name: university.name,
  address: university.address,
  description: university.description,
  createdAt: university.createdAt,
  updatedAt: university.updatedAt
});

// Chuẩn hóa text để search không cần gõ dấu tiếng Việt.
const normalizeSearch = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Hỗ trợ kiểu gõ tắt theo chữ cái đầu của từng từ.
const acronymSearch = (value: string) =>
  normalizeSearch(value)
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0])
    .join('');

const ensureActiveUniversity = async (id: string) => {
  const university = await prisma.university.findFirst({
    where: {
      id,
      deletedAt: null
    }
  });

  if (!university) {
    throw notFound('UNIVERSITY_NOT_FOUND', 'University not found');
  }

  return university;
};

const ensureUniqueActiveName = async (name: string, excludeId?: string) => {
  const existing = await prisma.university.findFirst({
    where: {
      deletedAt: null,
      name: {
        equals: name,
        mode: 'insensitive'
      },
      ...(excludeId ? { id: { not: excludeId } } : {})
    }
  });

  if (existing) {
    throw conflict('UNIVERSITY_NAME_EXISTS', 'University name already exists');
  }
};

export const universityService = {
  async list(input: ListUniversitiesInput) {
    const where: Prisma.UniversityWhereInput = {
      deletedAt: null
    };

    const skip = (input.page - 1) * input.limit;

    if (input.q) {
      // Lấy danh sách active rồi filter bằng normalize để bỏ giới hạn dấu của DB.
      const normalizedQuery = normalizeSearch(input.q);
      const allItems = await prisma.university.findMany({
        where,
        orderBy: { name: 'asc' }
      });
      const filtered = allItems.filter((university) =>
        [university.name, university.address, university.description].some((value) =>
          normalizeSearch(value).includes(normalizedQuery) || acronymSearch(value).includes(normalizedQuery)
        )
      );

      return {
        items: filtered.slice(skip, skip + input.limit).map(toPublicUniversity),
        total: filtered.length,
        page: input.page,
        limit: input.limit
      };
    }

    const [items, total] = await Promise.all([
      prisma.university.findMany({
        where,
        orderBy: { name: 'asc' },
        skip,
        take: input.limit
      }),
      prisma.university.count({ where })
    ]);

    return {
      items: items.map(toPublicUniversity),
      total,
      page: input.page,
      limit: input.limit
    };
  },

  async getById(id: string) {
    const university = await ensureActiveUniversity(id);
    return { university: toPublicUniversity(university) };
  },

  async create(input: CreateUniversityInput) {
    await ensureUniqueActiveName(input.name);

    const university = await prisma.university.create({
      data: input
    });

    return { university: toPublicUniversity(university) };
  },

  async update(id: string, input: UpdateUniversityInput) {
    await ensureActiveUniversity(id);

    if (input.name) {
      await ensureUniqueActiveName(input.name, id);
    }

    const university = await prisma.university.update({
      where: { id },
      data: input
    });

    return { university: toPublicUniversity(university) };
  },

  async softDelete(id: string) {
    await ensureActiveUniversity(id);

    await prisma.university.update({
      where: { id },
      data: {
        deletedAt: new Date()
      }
    });

    return { message: 'University deleted successfully' };
  }
};
