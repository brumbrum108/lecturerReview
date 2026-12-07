import { useState } from 'react';
import { Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { LecturerCard } from '../components/professors/LecturerCard';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Select } from '../components/ui/Input';
import { SkeletonCard } from '../components/ui/State';
import { useProfessors } from '../hooks/useProfessors';
import { api } from '../services/api';
import { LecturerSortOption } from '../types';

export function SearchPage() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [universityId, setUniversityId] = useState('');
  const [sort, setSort] = useState<LecturerSortOption>('name');
  const limit = 12;
  const { data, isLoading } = useProfessors(q, page, limit, universityId, sort);
  const universitiesQuery = useQuery({
    queryKey: ['browse-university-options'],
    queryFn: () => api.getUniversityList('', 1, 100),
  });
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-8">
      <div>
        <p className="editorial-eyebrow">Tra cứu</p>
        <h1 className="page-title mt-3">Tìm giảng viên</h1>
        <p className="mt-3 max-w-2xl text-charcoal">Tìm giảng viên theo tên, khoa/bộ môn hoặc trường.</p>
      </div>

      <div className="grid gap-3 rounded-[28px] border border-line bg-white p-4 shadow-soft md:grid-cols-[1fr_240px_240px]">
        <div className="relative">
          <Search className="absolute left-4 top-3.5 text-muted" size={18} />
          <Input
            className="pl-11"
            placeholder="Tìm tên giảng viên, khoa/bộ môn hoặc trường"
            value={q}
            onChange={(event) => {
              setQ(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select value={universityId} onChange={(event) => {
          setUniversityId(event.target.value);
          setPage(1);
        }}>
          <option value="">Tất cả trường</option>
          {universitiesQuery.data?.items.map((university) => (
            <option value={university.id} key={university.id}>{university.name}</option>
            ))}
        </Select>
        <Select value={sort} onChange={(event) => {
          setSort(event.target.value as LecturerSortOption);
          setPage(1);
        }}>
          <option value="name">Tên A-Z</option>
          <option value="rating">Điểm cao nhất</option>
          <option value="reviewed">Nhiều đánh giá nhất</option>
          <option value="easiest">Dễ nhất</option>
          <option value="hardest">Khó nhất</option>
        </Select>
      </div>

      {!isLoading && data?.items.length === 0 && (
        <Card className="shadow-none">
          <p className="text-sm font-semibold text-muted">Không tìm thấy giảng viên.</p>
        </Card>
      )}

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: 6 }).map((_, index) => <SkeletonCard key={index} />)
          : data?.items.map((lecturer) => <LecturerCard lecturer={lecturer} key={lecturer.id} />)}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] border border-line bg-white p-4 text-sm font-semibold text-muted">
        <span>{total === 0 ? '0' : `${(page - 1) * limit + 1}-${Math.min(total, page * limit)}`} / {total}</span>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button>
          <span className="px-2 font-black text-ink">{page}/{totalPages}</span>
          <Button type="button" variant="ghost" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Sau</Button>
        </div>
      </div>
    </div>
  );
}
