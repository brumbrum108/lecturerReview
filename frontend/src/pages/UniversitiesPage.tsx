import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Building2, GraduationCap, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LecturerCard } from '../components/professors/LecturerCard';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { SkeletonCard } from '../components/ui/State';
import { api, getApiErrorMessage } from '../services/api';

// Debounce search để không gọi API sau mỗi phím bấm.
function useDebouncedValue(value: string, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [delay, value]);

  return debounced;
}

export function UniversitiesPage() {
  const { id } = useParams();
  // Trang này dùng chung cho list trường và detail trường, dựa vào URL có id hay không.
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [lecturerPage, setLecturerPage] = useState(1);
  const debouncedQuery = useDebouncedValue(query);
  // Limit list trường và list professor cùng 12 để grid đầy vừa mắt.
  const limit = 12;
  const lecturerLimit = 12;
  // Khi đang ở detail thì tắt query list để tránh gọi API thừa.
  const universitiesQuery = useQuery({
    queryKey: ['universities', debouncedQuery, page],
    queryFn: () => api.getUniversityList(debouncedQuery, page, limit),
    enabled: !id,
  });
  const universityQuery = useQuery({
    queryKey: ['university', id],
    queryFn: () => api.getUniversity(id ?? ''),
    enabled: Boolean(id),
  });
  // Lấy professor theo từng trang, tránh load hết nếu một trường có nhiều người.
  const lecturersQuery = useQuery({
    queryKey: ['university-lecturers', id, lecturerPage],
    queryFn: () => api.getLecturers('', lecturerPage, lecturerLimit, id ?? ''),
    enabled: Boolean(id),
  });
  const total = universitiesQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const lecturerTotal = lecturersQuery.data?.total ?? 0;
  const lecturerTotalPages = Math.max(1, Math.ceil(lecturerTotal / lecturerLimit));

  // Search list trường thay đổi thì quay lại trang đầu.
  useEffect(() => {
    setPage(1);
  }, [debouncedQuery]);

  // Mở một trường khác thì quay lại trang professor đầu tiên.
  useEffect(() => {
    setLecturerPage(1);
  }, [id]);

  if (id) {
    const university = universityQuery.data;
    const lecturers = lecturersQuery.data?.items ?? [];

    // Nhánh detail: hiển thị thông tin trường và danh sách professor thuộc trường đó.
    return (
      <div className="space-y-8">
        <div>
          <Link to="/universities" className="inline-flex items-center gap-2 text-sm font-bold text-muted transition hover:text-ink">
            <ArrowLeft size={16} /> Danh sách trường
          </Link>
          {universityQuery.isLoading && <p className="mt-6 text-charcoal">Đang tải thông tin trường...</p>}
          {universityQuery.isError && (
            <p className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              {getApiErrorMessage(universityQuery.error)}
            </p>
          )}
          {university && (
            <section className="mt-6 rounded-[28px] border border-line bg-[#fbfbf8] p-6 shadow-soft">
              <div className="grid gap-5 lg:grid-cols-[1fr_220px] lg:items-end">
                <div>
                  {/* Block thông tin chính của trường. */}
                  <p className="editorial-eyebrow">Thông tin trường</p>
                  <h1 className="page-title mt-3">{university.name}</h1>
                  <p className="mt-4 flex items-start gap-2 text-charcoal">
                    <Building2 className="mt-1 shrink-0" size={18} />
                    {university.address || university.city || 'Chưa có địa chỉ'}
                  </p>
                  {university.description && (
                    <p className="mt-4 max-w-3xl leading-7 text-charcoal">{university.description}</p>
                  )}
                </div>
                {/* Số lượng professor lấy từ response phân trang. */}
                <div className="rounded-2xl border border-line bg-white px-4 py-5 text-center">
                  <p className="text-3xl font-black text-ink">{lecturersQuery.data?.total ?? 0}</p>
                  <p className="mt-1 text-xs font-bold text-muted">Giảng viên</p>
                </div>
              </div>
            </section>
          )}
        </div>

        <section>
          {/* Khu professor: card click được vì LecturerCard tự link tới /lecturers/:id. */}
          <div className="mb-5 flex items-center gap-2">
            <GraduationCap size={18} />
            <h2 className="text-xl font-black tracking-tight text-ink">Giảng viên</h2>
          </div>
          {lecturersQuery.isLoading && (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => <SkeletonCard key={index} />)}
            </div>
          )}
          {lecturersQuery.isError && (
            <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              {getApiErrorMessage(lecturersQuery.error)}
            </p>
          )}
          {!lecturersQuery.isLoading && !lecturersQuery.isError && lecturers.length === 0 && (
            <Card className="shadow-none">
              <p className="text-sm font-semibold text-muted">Trường này chưa có giảng viên.</p>
            </Card>
          )}
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {lecturers.map((lecturer) => <LecturerCard lecturer={lecturer} key={lecturer.id} />)}
          </div>
          {/* Phân trang professor để trường nhiều giảng viên vẫn load gọn. */}
          {lecturerTotal > 0 && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[28px] border border-line bg-white p-4 text-sm font-semibold text-muted">
              <span>
                {(lecturerPage - 1) * lecturerLimit + 1}-{Math.min(lecturerTotal, lecturerPage * lecturerLimit)} / {lecturerTotal}
              </span>
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" disabled={lecturerPage <= 1} onClick={() => setLecturerPage(lecturerPage - 1)}>Trước</Button>
                <span className="px-2 font-black text-ink">{lecturerPage}/{lecturerTotalPages}</span>
                <Button type="button" variant="ghost" disabled={lecturerPage >= lecturerTotalPages} onClick={() => setLecturerPage(lecturerPage + 1)}>Sau</Button>
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="editorial-eyebrow">Trường đại học</p>
        <h1 className="page-title mt-3">Tra cứu trường</h1>
        <p className="mt-3 max-w-2xl text-charcoal">
          Tìm các trường đang có trong hệ thống.
        </p>
      </div>

      <Card className="shadow-none">
        {/* Search trường dùng API đã hỗ trợ bỏ dấu ở backend. */}
        <div className="relative">
          <Search className="absolute left-4 top-3.5 text-muted" size={18} />
          <Input
            className="pl-11"
            placeholder="Tìm tên trường, địa chỉ hoặc mô tả"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </Card>

      {universitiesQuery.isLoading && <p className="text-charcoal">Đang tải danh sách trường...</p>}

      {universitiesQuery.isError && (
        <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {getApiErrorMessage(universitiesQuery.error)}
        </p>
      )}

      {!universitiesQuery.isLoading && universitiesQuery.data?.items.length === 0 && (
        <Card className="shadow-none">
          <p className="text-sm font-semibold text-muted">Không tìm thấy trường.</p>
        </Card>
      )}

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {universitiesQuery.data?.items.map((university) => (
          /* Mỗi card trường dẫn sang trang detail /universities/:id. */
          <Link to={`/universities/${university.id}`} key={university.id} className="block">
            <Card className="h-full shadow-none transition duration-200 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-lift">
              <div className="grid h-11 w-11 place-items-center rounded-2xl border border-line bg-[#f2f2ef] text-ink">
                <Building2 size={19} />
              </div>
              <h2 className="mt-5 text-lg font-black tracking-tight text-ink">{university.name}</h2>
              <p className="mt-2 text-sm font-semibold text-muted">
                {university.address || university.city || 'Chưa có địa chỉ'}
              </p>
              {university.description && (
                <p className="mt-3 text-sm leading-6 text-charcoal">{university.description}</p>
              )}
            </Card>
          </Link>
        ))}
      </div>

      {/* Phân trang list trường ở trang lookup chính. */}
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
