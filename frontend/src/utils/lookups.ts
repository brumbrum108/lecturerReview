import { departments, universities } from '../data/mockData';
export const universityName = (id: string) => universities.find(u => u.id === id)?.name ?? 'Không rõ trường';
export const departmentName = (id: string) => departments.find(d => d.id === id)?.name ?? 'Không rõ khoa/bộ môn';
export const clampRating = (n: number) => Math.max(0, Math.min(5, n));
