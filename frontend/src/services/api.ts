import axios from 'axios';
import { professors, reviews, departments } from '../data/mockData';
import { AddRequest, AddRequestPayload, AddRequestStatus, AuthResponse, Lecturer, LecturerComparePayload, LecturerCompareResponse, LecturerSortOption, ModerationReview, Professor, Review, ReviewFormValues, ReviewInteractionSummary, ReviewListResponse, ReviewReport, ReviewSortOption, SessionUser, SortOption, University } from '../types';
import { authStore } from './authStore';

export const http = axios.create({ baseURL: '/api' });

// Tự gắn token cho các API cần đăng nhập/admin.
http.interceptors.request.use((config) => {
  const token = authStore.getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

const wait = <T,>(data: T, delay = 350) => new Promise<T>(resolve => setTimeout(() => resolve(data), delay));

type UniversityListResponse = {
  items: University[];
  total: number;
  page: number;
  limit: number;
};

type LecturerListResponse = {
  items: Lecturer[];
  total: number;
  page: number;
  limit: number;
};

type LecturerPayload = {
  name: string;
  department: string;
  universityId: string;
};

type DashboardResponse = {
  savedProfessors: Lecturer[];
  savedReviews: Review[];
  myReviews: Review[];
};

type AddRequestListResponse = {
  items: AddRequest[];
  total: number;
  page: number;
  limit: number;
};

// Một object gom toàn bộ API để page/component không phải import axios trực tiếp.
export const api = {
  register: async (payload: { nickname: string; password: string }) => {
    const { data } = await http.post<{ user: SessionUser }>('/auth/register', payload);
    return data;
  },
  login: async (payload: { identifier: string; password: string }) => {
    const { data } = await http.post<AuthResponse>('/auth/login', payload);
    authStore.set({ accessToken: data.accessToken, user: data.user });
    return data;
  },
  logout: () => {
    authStore.clear();
  },
  getCurrentUser: async () => {
    const { data } = await http.get<{ user: SessionUser }>('/auth/me');
    return data.user;
  },
  getUniversities: async (query = '', page = 1, limit = 100) => {
    const { data } = await http.get<UniversityListResponse>('/universities', {
      params: { q: query || undefined, page, limit },
    });

    return data.items;
  },
  // Dùng khi cần cả items + total để phân trang.
  getUniversityList: async (query = '', page = 1, limit = 10) => {
    const { data } = await http.get<UniversityListResponse>('/universities', {
      params: { q: query || undefined, page, limit },
    });

    return data;
  },
  getUniversity: async (id: string) => {
    const { data } = await http.get<{ university: University }>(`/universities/${id}`);
    return data.university;
  },
  // Các API admin catalog, yêu cầu token ADMIN từ interceptor phía trên.
  createUniversity: async (payload: { name: string; address?: string; description?: string }) => {
    const { data } = await http.post<{ university: University }>('/admin/universities', payload);
    return data.university;
  },
  updateUniversity: async (id: string, payload: { name?: string; address?: string; description?: string }) => {
    const { data } = await http.patch<{ university: University }>(`/admin/universities/${id}`, payload);
    return data.university;
  },
  deleteUniversity: async (id: string) => {
    const { data } = await http.delete<{ message: string }>(`/admin/universities/${id}`);
    return data;
  },
  getLecturerList: async (query = '', page = 1, limit = 100, universityId = '') => {
    const { data } = await http.get<LecturerListResponse>('/admin/lecturers', {
      params: { q: query || undefined, page, limit, universityId: universityId || undefined },
    });

    return data;
  },
  getLecturers: async (query = '', page = 1, limit = 12, universityId = '', sort: LecturerSortOption = 'name') => {
    const { data } = await http.get<LecturerListResponse>('/lecturers', {
      params: { q: query || undefined, page, limit, universityId: universityId || undefined, sort },
    });

    return data;
  },
  // Profile professor/lecturer public.
  getLecturer: async (id: string) => {
    const { data } = await http.get<{ lecturer: Lecturer }>(`/lecturers/${id}`);
    return data.lecturer;
  },
  compareLecturers: async (payload: LecturerComparePayload) => {
    const { data } = await http.post<LecturerCompareResponse>('/lecturers/compare', payload);
    return data;
  },
  getSavedLecturers: async () => {
    const { data } = await http.get<{ items: Lecturer[] }>('/me/saved-lecturers');
    return data.items;
  },
  getSavedLecturerStatus: async (id: string) => {
    const { data } = await http.get<{ saved: boolean }>(`/me/saved-lecturers/${id}`);
    return data.saved;
  },
  getSavedReviews: async () => {
    const { data } = await http.get<{ items: Review[] }>('/me/saved-reviews');
    return data.items;
  },
  saveLecturer: async (id: string) => {
    const { data } = await http.post<{ saved: boolean }>(`/me/saved-lecturers/${id}`);
    return data.saved;
  },
  unsaveLecturer: async (id: string) => {
    const { data } = await http.delete<{ saved: boolean }>(`/me/saved-lecturers/${id}`);
    return data.saved;
  },
  createLecturer: async (payload: LecturerPayload) => {
    const { data } = await http.post<{ lecturer: Lecturer }>('/admin/lecturers', payload);
    return data.lecturer;
  },
  updateLecturer: async (id: string, payload: Partial<LecturerPayload>) => {
    const { data } = await http.patch<{ lecturer: Lecturer }>(`/admin/lecturers/${id}`, payload);
    return data.lecturer;
  },
  deleteLecturer: async (id: string) => {
    const { data } = await http.delete<{ message: string }>(`/admin/lecturers/${id}`);
    return data;
  },
  createAddRequest: async (payload: AddRequestPayload) => {
    // User submit request, backend lưu vào queue pending.
    const { data } = await http.post<{ request: AddRequest }>('/add-requests', payload);
    return data.request;
  },
  // Admin queue cho request thêm trường/professor.
  getAddRequests: async (page = 1, limit = 100) => {
    const { data } = await http.get<AddRequestListResponse>('/admin/add-requests', {
      params: { page, limit },
    });
    return data;
  },
  updateAddRequestStatus: async (id: string, status: Exclude<AddRequestStatus, 'PENDING'>) => {
    // Admin approve/reject một request cụ thể.
    const { data } = await http.patch<{ request: AddRequest }>(`/admin/add-requests/${id}`, { status });
    return data.request;
  },
  getDepartments: () => wait(departments),
  getProfessors: (query = '', sort: SortOption = 'highest') => wait([...professors].filter(p => p.name.toLowerCase().includes(query.toLowerCase())).sort((a,b)=> sort === 'reviewed' ? b.reviewCount-a.reviewCount : sort === 'liked' ? b.wouldTakeAgain-a.wouldTakeAgain : sort === 'easiest' ? a.difficulty-b.difficulty : sort === 'hardest' ? b.difficulty-a.difficulty : b.rating-a.rating)),
  getProfessor: (id: string) => wait(professors.find(p => p.id === id)),
  getReviewsByProfessor: (professorId: string, sort: SortOption = 'newest') => wait(reviews.filter(r => r.professorId === professorId).sort((a,b)=> sort === 'highest' ? b.rating-a.rating : sort === 'lowest' ? a.rating-b.rating : sort === 'liked' ? b.likes-a.likes : +new Date(b.createdAt)-+new Date(a.createdAt))),
  getCourseSuggestions: async (lecturerId: string, query = '') => {
    const { data } = await http.get<{ items: Array<{ courseCode: string; normalized: string }> }>(`/lecturers/${lecturerId}/courses`, {
      params: { q: query || undefined }
    });
    return data.items;
  },
  getLecturerReviews: async (lecturerId: string, page = 1, limit = 5, rating = '', sort: ReviewSortOption = 'newest') => {
    const { data } = await http.get<ReviewListResponse>(`/lecturers/${lecturerId}/reviews`, {
      params: { page, limit, rating: rating || undefined, sort }
    });
    return data;
  },
  getRecentReviews: async (limit = 8) => {
    const { data } = await http.get<{ items: Review[] }>('/reviews', {
      params: { limit }
    });
    return data.items;
  },
  voteReview: async (reviewId: string, value: 1 | -1) => {
    const { data } = await http.post<{ review: ReviewInteractionSummary }>(`/reviews/${reviewId}/vote`, { value });
    return data.review;
  },
  saveReview: async (reviewId: string) => {
    const { data } = await http.post<{ review: ReviewInteractionSummary }>(`/reviews/${reviewId}/save`);
    return data.review;
  },
  unsaveReview: async (reviewId: string) => {
    const { data } = await http.delete<{ review: ReviewInteractionSummary }>(`/reviews/${reviewId}/save`);
    return data.review;
  },
  reportReview: async (reviewId: string, reason: string) => {
    const { data } = await http.post<{ review: ReviewInteractionSummary }>(`/reviews/${reviewId}/report`, { reason });
    return data.review;
  },
  updateAnonymousReview: async (reviewId: string, content: string) => {
    const { data } = await http.patch<{ review: Review }>(`/reviews/${reviewId}/anonymous`, { content });
    return data.review;
  },
  updateMyReview: async (reviewId: string, content: string) => {
    const { data } = await http.patch<{ review: Review }>(`/reviews/${reviewId}/mine`, { content });
    return data.review;
  },
  getMyReviews: async () => {
    const { data } = await http.get<{ items: Review[] }>('/reviews/mine');
    return data.items;
  },
  getReviewReports: async () => {
    const { data } = await http.get<{ items: ReviewReport[] }>('/admin/reports');
    return data.items;
  },
  updateReviewReportStatus: async (userId: string, reviewId: string, status: ReviewReport['status']) => {
    const { data } = await http.patch<{ items: ReviewReport[] }>(`/admin/reports/${userId}/${reviewId}`, { status });
    return data.items;
  },
  getModerationReviews: async () => {
    const { data } = await http.get<{ items: ModerationReview[] }>('/admin/reports/moderation');
    return data.items;
  },
  updateModerationReviewStatus: async (reviewId: string, status: ModerationReview['moderationStatus']) => {
    const { data } = await http.patch<{ items: ModerationReview[] }>(`/admin/reports/moderation/${reviewId}`, { status });
    return data.items;
  },
  deleteReview: async (reviewId: string) => {
    const { data } = await http.delete<{ message: string }>(`/reviews/${reviewId}`);
    return data;
  },
  submitReview: async (payload: ReviewFormValues) => {
    const { data } = await http.post<{ review: unknown }>('/reviews', payload);
    return data.review;
  },
  getDashboard: async (): Promise<DashboardResponse> => ({
    savedProfessors: await api.getSavedLecturers(),
    savedReviews: await api.getSavedReviews(),
    myReviews: await api.getMyReviews()
  })
};

export function getApiErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string; code?: string }>(error)) {
    if (error.response?.data?.message) return error.response.data.message;
    if (error.response?.status) return `Yêu cầu lỗi với mã ${error.response.status}`;
    if (error.message === 'Network Error') return 'Không kết nối được máy chủ';
    return error.message;
  }

  return error instanceof Error ? error.message : 'Lỗi không xác định';
}
