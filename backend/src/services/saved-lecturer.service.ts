import { prisma } from '../config/prisma.js';
import { notFound } from '../utils/errors.js';
import type { PublicLecturer } from './lecturer.service.js';

const toPublicLecturer = (item: {
  lecturer: {
    id: string;
    name: string;
    department: string;
    universityId: string;
    university: { name: string };
    reviews: Array<{ rating: number; difficulty: number; wouldTakeAgain: boolean }>;
    createdAt: Date;
    updatedAt: Date;
  };
}): PublicLecturer => {
  const reviews = item.lecturer.reviews;
  const average = (values: number[]) =>
    values.length ? Number((values.reduce((total, value) => total + value, 0) / values.length).toFixed(1)) : null;
  const wouldTakeAgainCount = reviews.filter((review) => review.wouldTakeAgain).length;

  return {
    id: item.lecturer.id,
    name: item.lecturer.name,
    department: item.lecturer.department,
    universityId: item.lecturer.universityId,
    universityName: item.lecturer.university.name,
    averageRating: average(reviews.map((review) => review.rating)),
    averageDifficulty: average(reviews.map((review) => review.difficulty)),
    wouldTakeAgainPercent: reviews.length ? Math.round((wouldTakeAgainCount / reviews.length) * 100) : null,
    reviewCount: reviews.length,
    createdAt: item.lecturer.createdAt,
    updatedAt: item.lecturer.updatedAt
  };
};

const ensureActiveLecturer = async (lecturerId: string) => {
  const lecturer = await prisma.lecturer.findFirst({
    where: { id: lecturerId, deletedAt: null }
  });

  if (!lecturer) {
    throw notFound('LECTURER_NOT_FOUND', 'Lecturer not found');
  }
};

export const savedLecturerService = {
  async list(userId: string) {
    const items = await prisma.savedLecturer.findMany({
      where: {
        userId,
        lecturer: { deletedAt: null }
      },
      include: {
        lecturer: {
          include: {
            university: { select: { name: true } },
            reviews: {
              where: { moderationStatus: 'PUBLISHED' },
              select: { rating: true, difficulty: true, wouldTakeAgain: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return { items: items.map(toPublicLecturer) };
  },

  async status(userId: string, lecturerId: string) {
    const saved = await prisma.savedLecturer.findUnique({
      where: { userId_lecturerId: { userId, lecturerId } }
    });

    return { saved: Boolean(saved) };
  },

  async save(userId: string, lecturerId: string) {
    await ensureActiveLecturer(lecturerId);

    await prisma.savedLecturer.upsert({
      where: { userId_lecturerId: { userId, lecturerId } },
      update: {},
      create: { userId, lecturerId }
    });

    return { saved: true };
  },

  async unsave(userId: string, lecturerId: string) {
    await prisma.savedLecturer.deleteMany({
      where: { userId, lecturerId }
    });

    return { saved: false };
  }
};
