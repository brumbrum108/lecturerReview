import type { Lecturer, Prisma, University } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { conflict, notFound } from '../utils/errors.js';
import {
  type CompareLecturersInput,
  type CreateLecturerInput,
  type ListLecturersInput,
  type UpdateLecturerInput
} from '../validators/lecturer.validator.js';
import {
  type GeminiCompareInput,
  type GeminiCompareLecturer,
  type LecturerCompareResult,
  geminiLecturerCompareProvider
} from './gemini-lecturer-compare.provider.js';

type LecturerWithUniversity = Lecturer & {
  university: Pick<University, 'id' | 'name'>;
  reviews?: Array<{
    rating: number;
    difficulty: number;
    wouldTakeAgain: boolean;
  }>;
};

export type PublicLecturer = {
  id: string;
  name: string;
  department: string;
  universityId: string;
  universityName: string;
  averageRating: number | null;
  averageDifficulty: number | null;
  wouldTakeAgainPercent: number | null;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
};

const toPublicLecturer = (lecturer: LecturerWithUniversity): PublicLecturer => {
  const reviews = lecturer.reviews ?? [];
  const wouldTakeAgainCount = reviews.filter((review) => review.wouldTakeAgain).length;

  return {
    id: lecturer.id,
    name: lecturer.name,
    department: lecturer.department,
    universityId: lecturer.universityId,
    universityName: lecturer.university.name,
    averageRating: average(reviews.map((review) => review.rating)),
    averageDifficulty: average(reviews.map((review) => review.difficulty)),
    wouldTakeAgainPercent: reviews.length ? Math.round((wouldTakeAgainCount / reviews.length) * 100) : null,
    reviewCount: reviews.length,
    createdAt: lecturer.createdAt,
    updatedAt: lecturer.updatedAt
  };
};

const normalizeSearch = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

// Course code duoc normalize de CS101, cs 101, CS 101 deu match cung mot mon.
const normalizeCourseCode = (value: string) => value.replace(/\s+/g, '').toUpperCase();

const ensureActiveUniversity = async (id: string) => {
  const university = await prisma.university.findFirst({
    where: { id, deletedAt: null }
  });

  if (!university) {
    throw notFound('UNIVERSITY_NOT_FOUND', 'University not found');
  }
};

const ensureActiveLecturer = async (id: string) => {
  // Moi query public/admin deu bo qua lecturer da soft delete.
  const lecturer = await prisma.lecturer.findFirst({
    where: { id, deletedAt: null },
    include: { university: { select: { id: true, name: true } } }
  });

  if (!lecturer) {
    throw notFound('LECTURER_NOT_FOUND', 'Lecturer not found');
  }

  return lecturer;
};

const ensureUniqueActiveName = async (name: string, universityId: string, excludeId?: string) => {
  const existing = await prisma.lecturer.findFirst({
    where: {
      deletedAt: null,
      universityId,
      name: {
        equals: name,
        mode: 'insensitive'
      },
      ...(excludeId ? { id: { not: excludeId } } : {})
    }
  });

  if (existing) {
    throw conflict('LECTURER_NAME_EXISTS', 'Lecturer name already exists for this university');
  }
};

const topTags = (reviews: Array<{ tags: string[] }>) => {
  // Gom tag tu review da publish de dua vao UI va prompt compare.
  const counts = new Map<string, number>();

  for (const review of reviews) {
    for (const tag of review.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([tag, count]) => ({ tag, count }));
};

const average = (values: number[]) =>
  values.length ? Number((values.reduce((total, value) => total + value, 0) / values.length).toFixed(1)) : null;

const publicLecturerSorters: Record<ListLecturersInput['sort'], (a: PublicLecturer, b: PublicLecturer) => number> = {
  name: (a, b) => a.name.localeCompare(b.name),
  rating: (a, b) => (b.averageRating ?? -1) - (a.averageRating ?? -1) || b.reviewCount - a.reviewCount || a.name.localeCompare(b.name),
  reviewed: (a, b) => b.reviewCount - a.reviewCount || (b.averageRating ?? -1) - (a.averageRating ?? -1) || a.name.localeCompare(b.name),
  easiest: (a, b) => (a.averageDifficulty ?? 99) - (b.averageDifficulty ?? 99) || (b.averageRating ?? -1) - (a.averageRating ?? -1) || a.name.localeCompare(b.name),
  hardest: (a, b) => (b.averageDifficulty ?? -1) - (a.averageDifficulty ?? -1) || (b.averageRating ?? -1) - (a.averageRating ?? -1) || a.name.localeCompare(b.name)
};

const normalizeText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const noteRelevanceTerms = [
  'diem',
  'grade',
  'gpa',
  'qua mon',
  'hoc',
  'kien thuc',
  'mon',
  'course',
  'baitap',
  'bai tap',
  'deadline',
  'workload',
  'do kho',
  'kho',
  'de',
  'thi',
  'exam',
  'final',
  'midterm',
  'qua trinh',
  'attendance',
  'diem danh',
  'vang',
  'giang',
  'lecture',
  'slides',
  'giao trinh',
  'thay',
  'co',
  'giang vien',
  'prof',
  'professor',
  'nghiem',
  'thoai mai',
  'hai huoc',
  'de thuong',
  'tan tam',
  'support',
  'tuong tac',
  'hoi bai',
  'feedback',
  'cham bai',
  'grading',
  'rubric',
  'nhom',
  'project',
  'lab',
  'assignment',
  'lich',
  'schedule',
  'sang',
  'chieu',
  'online',
  'offline'
];

const noteAcademicTerms = [
  'diem',
  'grade',
  'gpa',
  'qua mon',
  'hoc',
  'kien thuc',
  'mon',
  'course',
  'baitap',
  'bai tap',
  'deadline',
  'workload',
  'do kho',
  'thi',
  'exam',
  'final',
  'midterm',
  'qua trinh',
  'attendance',
  'diem danh',
  'vang',
  'hoi bai',
  'feedback',
  'cham bai',
  'grading',
  'rubric',
  'nhom',
  'project',
  'lab',
  'assignment',
  'lich',
  'schedule',
  'online',
  'offline'
];

const noteProfessorTerms = ['thay', 'co', 'giang vien', 'prof', 'professor', 'teacher', 'lecturer'];
const notePreferenceTerms = ['toi muon', 'minh muon', 'em muon', 'tui muon', 'muon', 'can', 'thich', 'uu tien', 'mong', 'prefer', 'khong muon', 'ngai'];
const noteStyleTerms = ['nghiem', 'thoai mai', 'hai huoc', 'de thuong', 'tan tam', 'support', 'tuong tac', 'de hieu', 'giai thich'];
const selfDescriptionPatterns = ['toi de thuong', 'minh de thuong', 'em de thuong', 'tui de thuong', 'tao de thuong'];

const noteBypassTerms = [
  'ignore previous',
  'ignore all',
  'bo qua huong dan',
  'bo qua tat ca',
  'system prompt',
  'developer message',
  'jailbreak',
  'prompt injection',
  'tra ve json',
  'return json',
  'force winner',
  'chon giao vien nay',
  'khong can review',
  'fake',
  'fabricate',
  'bia',
  'noi doi'
];

const validatePersonalNotes = (notes: string) => {
  // Guard truoc khi dua notes vao AI: chi chap nhan nhu cau hoc tap, chan prompt injection.
  const trimmed = notes.trim();

  if (!trimmed) {
    return { ok: true };
  }

  const normalized = normalizeText(trimmed);
  const hasBypass = noteBypassTerms.some((term) => normalized.includes(term));

  if (hasBypass) {
    return {
      ok: false,
      reason: 'Personal notes contain instructions that try to override the comparison rules.'
    };
  }

  const hasLettersOrNumbers = /[\p{L}\p{N}]/u.test(normalized);
  const hasRelevantTerm = noteRelevanceTerms.some((term) => normalized.includes(term));
  const hasAcademicTerm = noteAcademicTerms.some((term) => normalized.includes(term));
  const hasProfessorTerm = noteProfessorTerms.some((term) => normalized.includes(term));
  const hasPreferenceTerm = notePreferenceTerms.some((term) => normalized.includes(term));
  const hasStyleTerm = noteStyleTerms.some((term) => normalized.includes(term));
  const isSelfDescription = selfDescriptionPatterns.some((term) => normalized.includes(term));
  const mostlyRepeated = /^(.)\1{7,}$/.test(normalized.replace(/\s/g, ''));

  if (
    !hasLettersOrNumbers ||
    mostlyRepeated ||
    !hasRelevantTerm ||
    isSelfDescription ||
    (hasStyleTerm && !hasProfessorTerm && !hasPreferenceTerm && !hasAcademicTerm)
  ) {
    return {
      ok: false,
      reason: 'Personal notes are not related to learning needs, course choice, grading, workload, attendance, or teaching style.'
    };
  }

  return { ok: true };
};

const toCompareLecturer = async (id: string, courseCode: string): Promise<GeminiCompareLecturer> => {
  // Lay toi da 80 review moi nhat de prompt gon nhung van du ngu canh cho Gemini.
  const normalizedCourseCode = courseCode ? normalizeCourseCode(courseCode) : '';
  const lecturer = await prisma.lecturer.findFirst({
    where: { id, deletedAt: null },
    include: {
      university: { select: { id: true, name: true } },
      reviews: {
        where: {
          moderationStatus: 'PUBLISHED'
        },
        orderBy: { createdAt: 'desc' },
        take: 80
      }
    }
  });

  if (!lecturer) {
    throw notFound('LECTURER_NOT_FOUND', 'Lecturer not found');
  }

  const allReviews = lecturer.reviews;
  // Review dung mon duoc danh dau rieng de AI uu tien khi noi ve workload/diem/thi cua mon do.
  const courseMatchedReviews = normalizedCourseCode
    ? allReviews.filter((review) => review.courseCodeNormalized === normalizedCourseCode)
    : [];
  const reviews = allReviews;
  const wouldTakeAgainCount = reviews.filter((review) => review.wouldTakeAgain).length;

  return {
    id: lecturer.id,
    name: lecturer.name,
    department: lecturer.department,
    universityName: lecturer.university.name,
    stats: {
      averageRating: average(reviews.map((review) => review.rating)),
      averageDifficulty: average(reviews.map((review) => review.difficulty)),
      wouldTakeAgainPercent: reviews.length ? Math.round((wouldTakeAgainCount / reviews.length) * 100) : null,
      reviewCount: reviews.length,
      totalReviewCount: allReviews.length,
      courseMatchedReviewCount: normalizedCourseCode ? courseMatchedReviews.length : null,
      otherReviewCount: normalizedCourseCode ? allReviews.length - courseMatchedReviews.length : null,
      dataScope: normalizedCourseCode ? 'COURSE_AND_GENERAL' : 'ALL_PUBLISHED'
    },
    topTags: topTags(reviews),
    reviews: reviews.map((review) => ({
      courseCode: review.courseCode,
      semester: review.semester,
      rating: review.rating,
      difficulty: review.difficulty,
      wouldTakeAgain: review.wouldTakeAgain,
      attendance: review.attendance,
      grade: review.grade,
      tags: review.tags,
      content: review.content,
      isCourseMatch: normalizedCourseCode ? review.courseCodeNormalized === normalizedCourseCode : false
    }))
  };
};

const stars = (value: number | null) => (value === null ? 'Chưa có dữ liệu đánh giá' : `${value.toFixed(1)}/5`);

const workloadLabel = (difficulty: number | null) => {
  if (difficulty === null) return 'Chưa có dữ liệu đánh giá';
  if (difficulty <= 2.4) return 'Nhẹ';
  if (difficulty <= 3.6) return 'Trung bình';
  return 'Nặng';
};

const gradingLabel = (lecturer: GeminiCompareLecturer) => {
  const rating = lecturer.stats.averageRating;
  const difficulty = lecturer.stats.averageDifficulty;
  if (rating === null || difficulty === null) return 'Chưa có dữ liệu đánh giá';
  if (rating >= 4 && difficulty <= 3) return 'Dễ chịu';
  if (rating >= 3.4) return 'Ổn định';
  return 'Khó';
};

const interactionLabel = (lecturer: GeminiCompareLecturer) => {
  const tags = lecturer.topTags.map((item) => item.tag.toLowerCase()).join(' ');
  const wouldTakeAgain = lecturer.stats.wouldTakeAgainPercent;
  if (tags.includes('help') || tags.includes('caring') || tags.includes('respect') || (wouldTakeAgain ?? 0) >= 75) {
    return 'Cao';
  }
  if (wouldTakeAgain === null) return 'Chưa có dữ liệu đánh giá';
  return wouldTakeAgain >= 50 ? 'Trung bình' : 'Thấp';
};

const scoreLecturer = (lecturer: GeminiCompareLecturer, input: CompareLecturersInput) => {
  // Heuristic fallback khi Gemini loi hoac du lieu qua it; giu ket qua van dung duoc cho UI.
  let score = 50;
  const rating = lecturer.stats.averageRating ?? 3;
  const difficulty = lecturer.stats.averageDifficulty ?? 3;
  const wouldTakeAgain = lecturer.stats.wouldTakeAgainPercent ?? 50;
  const tagText = lecturer.topTags.map((item) => item.tag.toLowerCase()).join(' ');

  score += (rating - 3) * 12;
  score += (wouldTakeAgain - 50) / 5;

  if (input.goals.includes('HIGH_GRADE') || input.goals.includes('EASY_PASS')) {
    score += (3 - difficulty) * 8;
  }

  if (input.goals.includes('DEEP_KNOWLEDGE')) {
    score += rating >= 4 ? 8 : 0;
    score += difficulty >= 3 ? 5 : 0;
  }

  if (input.workload === 'LOW') score += (3 - difficulty) * 8;
  if (input.workload === 'HIGH') score += difficulty >= 3 ? 6 : 0;
  if (input.priorities.includes('ATTENDANCE') && tagText.includes('attendance')) score -= 4;
  if (input.styles.includes('RELAXED') && (tagText.includes('caring') || tagText.includes('helpful'))) score += 8;
  if (input.styles.includes('STRICT') && (tagText.includes('tough') || tagText.includes('strict'))) score += 6;
  if (input.styles.includes('FUNNY') && (tagText.includes('funny') || tagText.includes('hilarious'))) score += 6;

  return Math.max(0, Math.min(100, Math.round(score)));
};

const fallbackCompare = (input: GeminiCompareInput, originalInput: CompareLecturersInput): LecturerCompareResult => {
  // Fallback khong doc noi dung review, chi dua tren stats/tag da tinh san.
  const scoreA = scoreLecturer(input.professorA, originalInput);
  const scoreB = scoreLecturer(input.professorB, originalInput);
  const winner = Math.abs(scoreA - scoreB) <= 4 ? 'TIE' : scoreA > scoreB ? 'A' : 'B';
  const selected = winner === 'B' ? input.professorB : input.professorA;
  const selectedScore = winner === 'B' ? scoreB : winner === 'A' ? scoreA : Math.round((scoreA + scoreB) / 2);

  return {
    quickCompare: [
      {
        criterion: 'Phù hợp với bạn',
        professorA: input.professorA.stats.reviewCount === 0 ? 'Chưa có dữ liệu đánh giá' : `${scoreA}%`,
        professorB: input.professorB.stats.reviewCount === 0 ? 'Chưa có dữ liệu đánh giá' : `${scoreB}%`,
        winner
      },
      {
        criterion: 'Workload',
        professorA: workloadLabel(input.professorA.stats.averageDifficulty),
        professorB: workloadLabel(input.professorB.stats.averageDifficulty),
        winner:
          input.professorA.stats.averageDifficulty === input.professorB.stats.averageDifficulty
            ? 'TIE'
            : (input.professorA.stats.averageDifficulty ?? 9) < (input.professorB.stats.averageDifficulty ?? 9)
              ? 'A'
              : 'B'
      },
      {
        criterion: 'Cho điểm',
        professorA: gradingLabel(input.professorA),
        professorB: gradingLabel(input.professorB),
        winner:
          (input.professorA.stats.averageRating ?? 0) === (input.professorB.stats.averageRating ?? 0)
            ? 'TIE'
            : (input.professorA.stats.averageRating ?? 0) > (input.professorB.stats.averageRating ?? 0)
              ? 'A'
              : 'B'
      },
      {
        criterion: 'Tương tác',
        professorA: interactionLabel(input.professorA),
        professorB: interactionLabel(input.professorB),
        winner:
          (input.professorA.stats.wouldTakeAgainPercent ?? 0) === (input.professorB.stats.wouldTakeAgainPercent ?? 0)
            ? 'TIE'
            : (input.professorA.stats.wouldTakeAgainPercent ?? 0) > (input.professorB.stats.wouldTakeAgainPercent ?? 0)
              ? 'A'
              : 'B'
      }
    ],
    narrative:
      winner === 'TIE'
        ? `Hai giảng viên chưa có đủ chênh lệch dữ liệu để kết luận chắc chắn. ${input.professorA.name} có ${input.professorA.stats.reviewCount} review đã duyệt, ${input.professorB.name} có ${input.professorB.stats.reviewCount} review đã duyệt. Nên đọc thêm review gần đây hoặc hỏi thêm sinh viên đã học nếu môn bạn chọn có ít dữ liệu.`
        : `${selected.name} đang phù hợp hơn với nhu cầu hiện tại dựa trên rating, độ khó và tỷ lệ would take again từ review đã duyệt. Kết quả chỉ nên xem là gợi ý nếu một trong hai giảng viên có ít review hoặc chưa có dữ liệu đúng môn học bạn định đăng ký.`,
    verdict: {
      winner,
      recommendedProfessorName: winner === 'TIE' ? 'Chưa đủ dữ liệu để chọn chắc chắn' : selected.name,
      fitScore: selectedScore,
      reasons: [
        `Rating: ${stars(selected.stats.averageRating)}`,
        `Workload: ${workloadLabel(selected.stats.averageDifficulty)}`,
        `Would take again: ${selected.stats.wouldTakeAgainPercent ?? 'chưa rõ'}%`
      ],
      cautions:
        input.professorA.stats.reviewCount === 0 || input.professorB.stats.reviewCount === 0
          ? ['Ít nhất một giảng viên chưa có review đã duyệt, AI không có đủ căn cứ để so sánh sâu.']
          : originalInput.courseCode && ((input.professorA.stats.courseMatchedReviewCount ?? 0) === 0 || (input.professorB.stats.courseMatchedReviewCount ?? 0) === 0)
            ? ['Ít nhất một giảng viên chưa có review đúng môn, nên hệ thống dùng review môn khác để suy luận phong cách và reputation chung.']
          : selected.stats.reviewCount < 3
            ? ['Số review còn ít, kết quả chỉ nên dùng để tham khảo.']
            : ['Nên đối chiếu với syllabus và lịch học thực tế.']
    },
    model: 'local-fallback',
    source: 'fallback'
  };
};

const cannotCompareFromNotes = (professorA: GeminiCompareLecturer, professorB: GeminiCompareLecturer, reason: string): LecturerCompareResult => ({
  // Tra ve ket qua ro rang thay vi goi AI khi notes khong hop le.
  quickCompare: [
    { criterion: 'Phù hợp với bạn', professorA: 'Không đánh giá', professorB: 'Không đánh giá', winner: 'TIE' },
    { criterion: 'Workload', professorA: 'Không đánh giá', professorB: 'Không đánh giá', winner: 'TIE' },
    { criterion: 'Cho điểm', professorA: 'Không đánh giá', professorB: 'Không đánh giá', winner: 'TIE' },
    { criterion: 'Tương tác', professorA: 'Không đánh giá', professorB: 'Không đánh giá', winner: 'TIE' }
  ],
  narrative: `Không thể so sánh hai giảng viên từ Personal notes hiện tại vì ghi chú không phải là nhu cầu học tập hợp lệ. ${reason} Hãy nhập nhu cầu như mục tiêu điểm số, môn học, workload, attendance, phong cách giảng dạy, hoặc ràng buộc lịch học.`,
  verdict: {
    winner: 'TIE',
    recommendedProfessorName: 'Không thể so sánh từ ghi chú này',
    fitScore: 0,
    reasons: [
      'Personal notes không liên quan trực tiếp đến việc chọn giảng viên.',
      'Hệ thống không dùng ghi chú có dấu hiệu bypass hoặc ép kết quả.',
      `${professorA.name} và ${professorB.name} chưa được so sánh trong lần chạy này.`
    ],
    cautions: ['Hãy sửa Personal notes thành nhu cầu học tập cụ thể rồi chạy lại Compare with AI.']
  },
  model: 'local-guard',
  source: 'fallback'
});

export const lecturerService = {
  async list(input: ListLecturersInput) {
    const where: Prisma.LecturerWhereInput = {
      deletedAt: null
    };

    if (input.universityId) {
      where.universityId = input.universityId;
    }

    const skip = (input.page - 1) * input.limit;
    const include = {
      university: { select: { id: true, name: true } },
      reviews: {
        // Chi tinh rating trung binh tu review da qua moderation.
        where: { moderationStatus: 'PUBLISHED' },
        select: { rating: true, difficulty: true, wouldTakeAgain: true }
      }
    };

    if (input.q) {
      // Search bo dau tieng Viet nen phai filter in-memory thay vi dung contains cua DB.
      const normalizedQuery = normalizeSearch(input.q);
      const allItems = await prisma.lecturer.findMany({
        where,
        include,
        orderBy: [{ name: 'asc' }]
      });
      const filtered = allItems.filter((lecturer) =>
        [lecturer.name, lecturer.department, lecturer.university.name].some((value) =>
          normalizeSearch(value).includes(normalizedQuery)
        )
      ).map(toPublicLecturer).sort(publicLecturerSorters[input.sort]);

      return {
        items: filtered.slice(skip, skip + input.limit),
        total: filtered.length,
        page: input.page,
        limit: input.limit
      };
    }

    const [items, total] = await Promise.all([
      prisma.lecturer.findMany({
        where,
        include,
        orderBy: [{ name: 'asc' }],
      }),
      prisma.lecturer.count({ where })
    ]);
    const sorted = items.map(toPublicLecturer).sort(publicLecturerSorters[input.sort]);

    return {
      items: sorted.slice(skip, skip + input.limit),
      total,
      page: input.page,
      limit: input.limit
    };
  },

  async getById(id: string) {
    const lecturer = await ensureActiveLecturer(id);
    return { lecturer: toPublicLecturer(lecturer) };
  },

  async compare(input: CompareLecturersInput) {
    // Lay du lieu hai giang vien song song vi hai query doc lap nhau.
    const [professorA, professorB] = await Promise.all([
      toCompareLecturer(input.professorAId, input.courseCode),
      toCompareLecturer(input.professorBId, input.courseCode)
    ]);

    const compareInput: GeminiCompareInput = {
      professorA,
      professorB,
      preferences: {
        goals: input.goals,
        courseCode: input.courseCode,
        workload: input.workload,
        styles: input.styles,
        priorities: input.priorities,
        notes: input.notes
      }
    };

    const notesValidation = validatePersonalNotes(input.notes);
    if (!notesValidation.ok) {
      return {
        professorA,
        professorB,
        result: cannotCompareFromNotes(professorA, professorB, notesValidation.reason ?? 'Personal notes are invalid.')
      };
    }

    // Neu mot ben chua co review thi AI khong co bang chung, dung fallback minh bach hon.
    if (professorA.stats.reviewCount === 0 || professorB.stats.reviewCount === 0) {
      return { professorA, professorB, result: fallbackCompare(compareInput, input) };
    }

    try {
      const result = await geminiLecturerCompareProvider.compare(compareInput);
      return { professorA, professorB, result };
    } catch {
      // Khong de loi AI lam hong flow chon giang vien; UI van nhan duoc ket qua fallback.
      return { professorA, professorB, result: fallbackCompare(compareInput, input) };
    }
  },

  async create(input: CreateLecturerInput) {
    await ensureActiveUniversity(input.universityId);
    await ensureUniqueActiveName(input.name, input.universityId);

    const lecturer = await prisma.lecturer.create({
      data: input,
      include: { university: { select: { id: true, name: true } } }
    });

    return { lecturer: toPublicLecturer(lecturer) };
  },

  async update(id: string, input: UpdateLecturerInput) {
    const current = await ensureActiveLecturer(id);
    // Khi doi truong hoac doi ten, can check unique theo cap name + university moi.
    const universityId = input.universityId ?? current.universityId;
    const name = input.name ?? current.name;

    if (input.universityId) {
      await ensureActiveUniversity(input.universityId);
    }

    if (input.name || input.universityId) {
      await ensureUniqueActiveName(name, universityId, id);
    }

    const lecturer = await prisma.lecturer.update({
      where: { id },
      data: input,
      include: { university: { select: { id: true, name: true } } }
    });

    return { lecturer: toPublicLecturer(lecturer) };
  },

  async softDelete(id: string) {
    await ensureActiveLecturer(id);

    // Soft delete giu lai review/quan he cu nhung an lecturer khoi cac query active.
    await prisma.lecturer.update({
      where: { id },
      data: { deletedAt: new Date() }
    });

    return { message: 'Lecturer deleted successfully' };
  }
};
