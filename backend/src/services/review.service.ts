import { Prisma } from '@prisma/client';
import { createHash } from 'node:crypto';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { conflict, notFound, tooManyRequests } from '../utils/errors.js';
import { moderationPipeline } from './moderation/moderation-pipeline.service.js';
import type { CreateReviewInput, ListCourseSuggestionsInput, ListRecentReviewsInput, ListReviewsInput, ReportReviewInput, UpdateAnonymousReviewInput, UpdateReviewModerationStatusInput, UpdateReviewReportStatusInput, VoteReviewInput } from '../validators/review.validator.js';

const REVIEW_COOLDOWN_MS = 1000 * 60;
const REVIEW_RATE_LIMIT_WINDOW_MS = 1000 * 60 * 30;
const REVIEW_RATE_LIMIT_MAX = 5;

const normalizeCourseCode = (value: string) => value.replace(/\s+/g, '').toUpperCase();
const hashDeviceId = (value: string) =>
  // Hash deviceId cung JWT_SECRET de khong luu raw fingerprint vao DB.
  createHash('sha256')
    .update(`${env.JWT_SECRET}:${value.trim()}`)
    .digest('hex');

type ReviewWithCounts = {
  id: string;
  lecturerId: string;
  authorUserId?: string | null;
  courseCode: string;
  semester: string;
  rating: number;
  difficulty: number;
  wouldTakeAgain: boolean;
  attendance: string;
  textbook: string;
  grade: string | null;
  content: string;
  tags: string[];
  moderationStatus: string;
  createdAt: Date;
  votes: Array<{ userId: string; value: number }>;
  savedBy: Array<{ userId: string }>;
  reports: Array<{ userId: string }>;
  anonymousSessionHash?: string | null;
  lecturer?: {
    name: string;
    university: { name: string };
  };
};

const canEditAnonymousReview = (review: { anonymousSessionHash?: string | null; createdAt: Date }, anonymousSessionHash?: string | null) =>
  // Anonymous review chi sua duoc trong 48h va dung session da tao review.
  Boolean(
    anonymousSessionHash &&
      review.anonymousSessionHash &&
      review.anonymousSessionHash === anonymousSessionHash &&
      Date.now() - review.createdAt.getTime() <= 1000 * 60 * 60 * 48
  );

const canEditReview = (review: ReviewWithCounts, userId?: string, anonymousSessionHash?: string | null) =>
  Boolean((userId && review.authorUserId === userId) || canEditAnonymousReview(review, anonymousSessionHash));

const toPublicReview = (review: ReviewWithCounts, userId?: string, anonymousSessionHash?: string | null) => ({
  id: review.id,
  professorId: review.lecturerId,
  lecturerName: review.lecturer?.name,
  universityName: review.lecturer?.university.name,
  courseCode: review.courseCode,
  semester: review.semester,
  rating: review.rating,
  difficulty: review.difficulty,
  wouldTakeAgain: review.wouldTakeAgain,
  attendance: review.attendance,
  textbook: review.textbook,
  grade: review.grade ?? undefined,
  content: review.content,
  tags: review.tags,
  moderationStatus: review.moderationStatus,
  likes: review.votes.filter((vote) => vote.value === 1).length,
  dislikes: review.votes.filter((vote) => vote.value === -1).length,
  saved: userId ? review.savedBy.some((item) => item.userId === userId) : false,
  userVote: userId ? review.votes.find((vote) => vote.userId === userId)?.value ?? null : null,
  reported: userId ? review.reports.some((item) => item.userId === userId) : false,
  canEdit: canEditReview(review, userId, anonymousSessionHash),
  createdAt: review.createdAt
});

const includeReviewCounts = {
  // Include cac relation can de tinh likes/saved/reported trong response public.
  lecturer: { select: { name: true, university: { select: { name: true } } } },
  votes: { select: { userId: true, value: true } },
  savedBy: { select: { userId: true } },
  reports: { select: { userId: true } }
};

const publishedReviewWhere = { moderationStatus: 'PUBLISHED' };

const ensureReview = async (reviewId: string) => {
  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { id: true }
  });

  if (!review) {
    throw notFound('REVIEW_NOT_FOUND', 'Review not found');
  }
};

const buildReviewRateLimitWhere = (deviceHash: string, anonymousSessionHash: string, userId?: string) => ({
  OR: [
    { deviceHash },
    { anonymousSessionHash },
    ...(userId ? [{ authorUserId: userId }] : [])
  ]
});

const buildDuplicateReviewWhere = (lecturerId: string, courseCodeNormalized: string, deviceHash: string, anonymousSessionHash: string, userId?: string) => ({
  lecturerId,
  courseCodeNormalized,
  OR: [
    { deviceHash },
    { anonymousSessionHash },
    ...(userId ? [{ authorUserId: userId }] : [])
  ]
});

const enforceReviewSubmissionLimit = async (deviceHash: string, anonymousSessionHash: string, userId?: string) => {
  // Rate limit gom userId, anonymous session va device hash de han che spam ca khi chua login.
  const now = Date.now();
  const where = buildReviewRateLimitWhere(deviceHash, anonymousSessionHash, userId);
  const latestReview = await prisma.review.findFirst({
    where,
    select: { createdAt: true },
    orderBy: { createdAt: 'desc' }
  });

  if (latestReview) {
    const retryAfterMs = REVIEW_COOLDOWN_MS - (now - latestReview.createdAt.getTime());

    if (retryAfterMs > 0) {
      throw tooManyRequests(
        'REVIEW_COOLDOWN_ACTIVE',
        'Bạn vừa gửi đánh giá. Vui lòng chờ 1 phút trước khi gửi tiếp.',
        { retryAfterSeconds: Math.ceil(retryAfterMs / 1000) }
      );
    }
  }

  const windowStart = new Date(now - REVIEW_RATE_LIMIT_WINDOW_MS);
  const recentReviewCount = await prisma.review.count({
    where: {
      ...where,
      createdAt: { gte: windowStart }
    }
  });

  if (recentReviewCount >= REVIEW_RATE_LIMIT_MAX) {
    const oldestRecentReview = await prisma.review.findFirst({
      where: {
        ...where,
        createdAt: { gte: windowStart }
      },
      select: { createdAt: true },
      orderBy: { createdAt: 'asc' }
    });
    const retryAfterMs = oldestRecentReview
      ? REVIEW_RATE_LIMIT_WINDOW_MS - (now - oldestRecentReview.createdAt.getTime())
      : REVIEW_RATE_LIMIT_WINDOW_MS;

    throw tooManyRequests(
      'REVIEW_RATE_LIMIT_EXCEEDED',
      'Bạn đã gửi tối đa 5 đánh giá trong 30 phút. Vui lòng thử lại sau.',
      { retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) }
    );
  }
};

export const reviewService = {
  async create(input: CreateReviewInput, anonymousSessionHash: string, userId?: string) {
    const lecturer = await prisma.lecturer.findFirst({
      where: {
        id: input.professorId,
        universityId: input.universityId,
        deletedAt: null
      }
    });

    if (!lecturer) {
      throw notFound('LECTURER_NOT_FOUND', 'Lecturer not found for selected university');
    }

    const deviceHash = hashDeviceId(input.deviceId);
    const courseCodeNormalized = normalizeCourseCode(input.courseCode);
    // Neu client retry cung review, tra lai id cu de request idempotent hon.
    const duplicateDeviceReview = await prisma.review.findFirst({
      where: buildDuplicateReviewWhere(input.professorId, courseCodeNormalized, deviceHash, anonymousSessionHash, userId),
      select: { id: true }
    });

    if (duplicateDeviceReview) {
      return {
        review: { id: duplicateDeviceReview.id },
        moderation: {
          status: 'PUBLISHED',
          decision: 'ALLOW'
        }
      };
    }

    await enforceReviewSubmissionLimit(deviceHash, anonymousSessionHash, userId);

    // Moderation chay truoc khi luu de set trang thai PUBLISHED/PENDING/REJECTED ngay luc tao.
    const moderation = await moderationPipeline.checkReview({ text: input.content });
    try {
      const review = await prisma.review.create({
        data: {
          lecturerId: input.professorId,
          authorUserId: userId,
          universityId: input.universityId,
          courseCode: input.courseCode,
          courseCodeNormalized,
          semester: input.semester,
          rating: input.rating,
          difficulty: input.difficulty,
          wouldTakeAgain: input.wouldTakeAgain === 'Yes',
          attendance: input.attendance,
          textbook: input.textbook,
          grade: input.grade || null,
          content: input.content,
          tags: input.tags,
          deviceHash,
          anonymousSessionHash,
          moderationStatus: moderation.status,
          moderationDecision: moderation.decision,
          moderationReason: moderation.reason,
          moderationModel: moderation.model,
          moderationResult: moderation.result as Prisma.InputJsonValue,
          moderationScore: moderation.score,
          moderatedAt: moderation.moderatedAt
        }
      });

      const { deviceHash: _deviceHash, anonymousSessionHash: _anonymousSessionHash, ...publicReview } = review;

      return {
        review: publicReview,
        moderation: {
          status: moderation.status,
          decision: moderation.decision
        }
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        // Xu ly race condition khi hai request duplicate tao review cung luc.
        const existingReview = await prisma.review.findFirst({
          where: buildDuplicateReviewWhere(input.professorId, courseCodeNormalized, deviceHash, anonymousSessionHash, userId),
          select: { id: true }
        });

        if (existingReview) {
          return {
            review: { id: existingReview.id },
            moderation: {
              status: 'PUBLISHED',
              decision: 'ALLOW'
            }
          };
        }
      }

      throw error;
    }
  },

  async listByLecturer(lecturerId: string, input: ListReviewsInput, userId?: string, anonymousSessionHash?: string | null) {
    const lecturer = await prisma.lecturer.findFirst({
      where: {
        id: lecturerId,
        deletedAt: null
      },
      select: { id: true }
    });

    if (!lecturer) {
      throw notFound('LECTURER_NOT_FOUND', 'Lecturer not found');
    }

    const skip = (input.page - 1) * input.limit;
    // Stats luon tinh tren tat ca review published, khong bi anh huong boi filter rating cua trang hien tai.
    const statsWhere = { lecturerId, ...publishedReviewWhere };
    const where = {
      ...statsWhere,
      ...(input.rating ? { rating: input.rating } : {})
    };
    const orderBy =
      input.sort === 'highest'
        ? [{ rating: 'desc' as const }, { createdAt: 'desc' as const }]
        : input.sort === 'lowest'
          ? [{ rating: 'asc' as const }, { createdAt: 'desc' as const }]
          : [{ createdAt: 'desc' as const }];
    const [total, reviewsForPage, aggregate] = await Promise.all([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        include: includeReviewCounts,
        orderBy,
        ...(input.sort === 'liked' ? {} : { skip, take: input.limit })
      }),
      prisma.review.aggregate({
        where: statsWhere,
        _avg: { rating: true }
      })
    ]);
    const reviews = input.sort === 'liked'
      // Sort liked can tinh tu relation votes nen lam in-memory roi moi paginate.
      ? reviewsForPage
        .sort((a, b) =>
          b.votes.filter((vote) => vote.value === 1).length - a.votes.filter((vote) => vote.value === 1).length ||
          b.createdAt.getTime() - a.createdAt.getTime()
        )
        .slice(skip, skip + input.limit)
      : reviewsForPage;

    const wouldTakeAgainCount = await prisma.review.count({
      where: { lecturerId, wouldTakeAgain: true, ...publishedReviewWhere }
    });
    const statsTotal = await prisma.review.count({ where: statsWhere });

    return {
      items: reviews.map((review) => toPublicReview(review, userId, anonymousSessionHash)),
      total,
      page: input.page,
      limit: input.limit,
      stats: {
        averageRating: statsTotal ? Number((aggregate._avg.rating ?? 0).toFixed(1)) : null,
        wouldTakeAgainPercent: statsTotal ? Math.round((wouldTakeAgainCount / statsTotal) * 100) : null,
        reviewCount: statsTotal
      }
    };
  },

  async listRecent(input: ListRecentReviewsInput) {
    const reviews = await prisma.review.findMany({
      where: publishedReviewWhere,
      include: includeReviewCounts,
      orderBy: { createdAt: 'desc' },
      take: input.limit
    });

    return {
      items: reviews.map((review) => toPublicReview(review))
    };
  },

  async vote(userId: string, reviewId: string, input: VoteReviewInput) {
    await ensureReview(reviewId);

    const existing = await prisma.reviewVote.findUnique({
      where: { userId_reviewId: { userId, reviewId } }
    });

    if (existing?.value === input.value) {
      // Bam lai cung nut like/dislike thi toggle off.
      await prisma.reviewVote.delete({
        where: { userId_reviewId: { userId, reviewId } }
      });
    } else {
      await prisma.reviewVote.upsert({
        where: { userId_reviewId: { userId, reviewId } },
        update: { value: input.value },
        create: { userId, reviewId, value: input.value }
      });
    }

    return this.getInteractionSummary(userId, reviewId);
  },

  async save(userId: string, reviewId: string) {
    await ensureReview(reviewId);

    await prisma.savedReview.upsert({
      where: { userId_reviewId: { userId, reviewId } },
      update: {},
      create: { userId, reviewId }
    });

    return this.getInteractionSummary(userId, reviewId);
  },

  async unsave(userId: string, reviewId: string) {
    await prisma.savedReview.deleteMany({
      where: { userId, reviewId }
    });

    return this.getInteractionSummary(userId, reviewId);
  },

  async report(userId: string, reviewId: string, input: ReportReviewInput) {
    await ensureReview(reviewId);

    await prisma.reviewReport.upsert({
      where: { userId_reviewId: { userId, reviewId } },
      update: { reason: input.reason },
      create: { userId, reviewId, reason: input.reason }
    });

    return this.getInteractionSummary(userId, reviewId);
  },

  async listReports() {
    const reports = await prisma.reviewReport.findMany({
      include: {
        user: { select: { id: true, email: true, nickname: true } },
        review: {
          include: {
            lecturer: {
              include: {
                university: { select: { id: true, name: true } }
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    return {
      items: reports.map((report) => ({
        userId: report.userId,
        reviewId: report.reviewId,
        reason: report.reason,
        status: report.status,
        resolvedAt: report.resolvedAt,
        createdAt: report.createdAt,
        reporter: {
          id: report.user.id,
          email: report.user.email,
          nickname: report.user.nickname
        },
        review: {
          id: report.review.id,
          professorId: report.review.lecturerId,
          lecturerName: report.review.lecturer.name,
          universityName: report.review.lecturer.university.name,
          courseCode: report.review.courseCode,
          semester: report.review.semester,
          rating: report.review.rating,
          difficulty: report.review.difficulty,
          content: report.review.content,
          createdAt: report.review.createdAt
        }
      }))
    };
  },

  async updateReportStatus(userId: string, reviewId: string, input: UpdateReviewReportStatusInput) {
    const report = await prisma.reviewReport.findUnique({
      where: { userId_reviewId: { userId, reviewId } },
      select: { userId: true, reviewId: true }
    });

    if (!report) {
      throw notFound('REVIEW_REPORT_NOT_FOUND', 'Review report not found');
    }

    await prisma.reviewReport.update({
      where: { userId_reviewId: { userId, reviewId } },
      data: {
        status: input.status,
        resolvedAt: input.status === 'RESOLVED' ? new Date() : null
      }
    });

    return this.listReports();
  },

  async listModerationQueue() {
    const reviews = await prisma.review.findMany({
      where: { moderationStatus: { in: ['PENDING', 'REJECTED'] } },
      include: {
        lecturer: {
          include: {
            university: { select: { id: true, name: true } }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    return {
      items: reviews.map((review) => ({
        id: review.id,
        professorId: review.lecturerId,
        lecturerName: review.lecturer.name,
        universityName: review.lecturer.university.name,
        courseCode: review.courseCode,
        semester: review.semester,
        rating: review.rating,
        difficulty: review.difficulty,
        content: review.content,
        moderationStatus: review.moderationStatus,
        moderationDecision: review.moderationDecision,
        moderationReason: review.moderationReason,
        moderationModel: review.moderationModel,
        moderationScore: review.moderationScore,
        moderationResult: review.moderationResult,
        moderatedAt: review.moderatedAt,
        createdAt: review.createdAt
      }))
    };
  },

  async updateModerationStatus(reviewId: string, input: UpdateReviewModerationStatusInput) {
    await ensureReview(reviewId);

    await prisma.review.update({
      where: { id: reviewId },
      data: {
        moderationStatus: input.status,
        moderationDecision: input.status === 'PUBLISHED' ? 'ALLOW' : input.status === 'REJECTED' ? 'REJECT' : 'PENDING',
        moderatedAt: new Date()
      }
    });

    return this.listModerationQueue();
  },

  async delete(reviewId: string) {
    await ensureReview(reviewId);

    await prisma.review.delete({
      where: { id: reviewId }
    });

    return { message: 'Review deleted' };
  },

  async deleteOwned(userId: string, reviewId: string) {
    const review = await prisma.review.findFirst({
      where: { id: reviewId, authorUserId: userId },
      select: { id: true }
    });

    if (!review) {
      throw notFound('REVIEW_NOT_FOUND', 'Review not found');
    }

    await prisma.review.delete({
      where: { id: reviewId }
    });

    return { message: 'Review deleted' };
  },

  async updateAnonymous(reviewId: string, input: UpdateAnonymousReviewInput, anonymousSessionHash: string | null) {
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      include: includeReviewCounts
    });

    if (!review) {
      throw notFound('REVIEW_NOT_FOUND', 'Review not found');
    }

    if (!canEditAnonymousReview(review, anonymousSessionHash)) {
      throw conflict('ANONYMOUS_REVIEW_EDIT_EXPIRED', 'This anonymous review can no longer be edited.');
    }

    // Sua content phai moderation lai vi trang thai review co the thay doi.
    const moderation = await moderationPipeline.checkReview({ text: input.content });
    const updatedReview = await prisma.review.update({
      where: { id: reviewId },
      data: {
        content: input.content,
        moderationStatus: moderation.status,
        moderationDecision: moderation.decision,
        moderationReason: moderation.reason,
        moderationModel: moderation.model,
        moderationResult: moderation.result as Prisma.InputJsonValue,
        moderationScore: moderation.score,
        moderatedAt: moderation.moderatedAt
      },
      include: includeReviewCounts
    });

    return { review: toPublicReview(updatedReview, undefined, anonymousSessionHash) };
  },

  async updateOwned(userId: string, reviewId: string, input: UpdateAnonymousReviewInput) {
    const review = await prisma.review.findFirst({
      where: { id: reviewId, authorUserId: userId },
      select: { id: true }
    });

    if (!review) {
      throw notFound('REVIEW_NOT_FOUND', 'Review not found');
    }

    const moderation = await moderationPipeline.checkReview({ text: input.content });
    const updatedReview = await prisma.review.update({
      where: { id: reviewId },
      data: {
        content: input.content,
        moderationStatus: moderation.status,
        moderationDecision: moderation.decision,
        moderationReason: moderation.reason,
        moderationModel: moderation.model,
        moderationResult: moderation.result as Prisma.InputJsonValue,
        moderationScore: moderation.score,
        moderatedAt: moderation.moderatedAt
      },
      include: includeReviewCounts
    });

    return { review: toPublicReview(updatedReview, userId) };
  },

  async listMine(userId: string) {
    const reviews = await prisma.review.findMany({
      where: { authorUserId: userId },
      include: includeReviewCounts,
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    return {
      items: reviews.map((review) => toPublicReview(review, userId))
    };
  },

  async getInteractionSummary(userId: string, reviewId: string) {
    const [likes, dislikes, saved, vote, report] = await Promise.all([
      prisma.reviewVote.count({ where: { reviewId, value: 1 } }),
      prisma.reviewVote.count({ where: { reviewId, value: -1 } }),
      prisma.savedReview.findUnique({ where: { userId_reviewId: { userId, reviewId } } }),
      prisma.reviewVote.findUnique({ where: { userId_reviewId: { userId, reviewId } } }),
      prisma.reviewReport.findUnique({ where: { userId_reviewId: { userId, reviewId } } })
    ]);

    return {
      review: {
        id: reviewId,
        likes,
        dislikes,
        saved: Boolean(saved),
        userVote: vote?.value ?? null,
        reported: Boolean(report)
      }
    };
  },

  async listSaved(userId: string) {
    const items = await prisma.savedReview.findMany({
      where: { userId },
      include: {
        review: {
          include: includeReviewCounts
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return {
      items: items.filter((item) => item.review.moderationStatus === 'PUBLISHED').map((item) => toPublicReview(item.review, userId))
    };
  },

  async listCourseSuggestions(lecturerId: string, input: ListCourseSuggestionsInput) {
    const normalizedQuery = normalizeCourseCode(input.q);
    const reviews = await prisma.review.findMany({
      where: {
        lecturerId,
        ...publishedReviewWhere,
        ...(normalizedQuery
          ? { courseCodeNormalized: { contains: normalizedQuery, mode: 'insensitive' } }
          : {})
      },
      select: {
        courseCode: true,
        courseCodeNormalized: true
      },
      orderBy: { createdAt: 'desc' },
      take: 200
    });

    const seen = new Set<string>();
    const items: Array<{ courseCode: string; normalized: string }> = [];

    // Giu version courseCode nguoi dung nhap gan nhat, dedupe bang normalized code.
    for (const review of reviews) {
      if (seen.has(review.courseCodeNormalized)) continue;
      seen.add(review.courseCodeNormalized);
      items.push({ courseCode: review.courseCode, normalized: review.courseCodeNormalized });
      if (items.length >= input.limit) break;
    }

    return { items };
  }
};
