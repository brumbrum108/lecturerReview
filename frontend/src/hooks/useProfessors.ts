import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { LecturerSortOption } from '../types';
export const useProfessors = (query = '', page = 1, limit = 12, universityId = '', sort: LecturerSortOption = 'name') => useQuery({ queryKey: ['lecturers', query, page, limit, universityId, sort], queryFn: () => api.getLecturers(query, page, limit, universityId, sort) });
export const useProfessor = (id: string) => useQuery({ queryKey: ['professor', id], queryFn: () => api.getProfessor(id) });
export const useProfessorReviews = (id: string, sort = 'newest') => useQuery({ queryKey: ['reviews', id, sort], queryFn: () => api.getReviewsByProfessor(id, sort as any) });
