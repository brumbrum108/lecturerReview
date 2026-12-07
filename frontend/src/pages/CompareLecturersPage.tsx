import { FormEvent, useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertTriangle, BrainCircuit, Check, Search, Trophy, WandSparkles } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Textarea } from '../components/ui/Input';
import { api, getApiErrorMessage } from '../services/api';
import { CompareGoal, ComparePriority, CompareStyle, CompareWorkload, Lecturer, LecturerComparePayload, LecturerComparePerson } from '../types';
import { cn } from '../utils/cn';

const goalOptions: Array<{ value: CompareGoal; label: string }> = [
  { value: 'HIGH_GRADE', label: 'Điểm cao' },
  { value: 'DEEP_KNOWLEDGE', label: 'Hiểu sâu' },
  { value: 'EASY_PASS', label: 'Qua môn dễ' },
];

const workloadOptions: Array<{ value: CompareWorkload; label: string }> = [
  { value: 'LOW', label: 'Muốn nhẹ' },
  { value: 'MEDIUM', label: 'Vừa phải' },
  { value: 'HIGH', label: 'Nặng cũng được' },
];

const styleOptions: Array<{ value: CompareStyle; label: string }> = [
  { value: 'STRICT', label: 'Nghiêm' },
  { value: 'RELAXED', label: 'Thoải mái' },
  { value: 'FUNNY', label: 'Vui tính' },
];

const priorityOptions: Array<{ value: ComparePriority; label: string }> = [
  { value: 'FINAL_EXAM', label: 'Thi cuối kỳ' },
  { value: 'PROCESS', label: 'Điểm quá trình' },
  { value: 'ATTENDANCE', label: 'Điểm danh' },
];

function toggleValue<T extends string>(items: T[], value: T) {
  return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
}

function OptionPills<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T[];
  onChange: (next: T[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = value.includes(option.value);

        return (
          <button
            key={option.value}
            type="button"
            className={cn(
              'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-bold transition',
              active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-charcoal hover:border-ink'
            )}
            onClick={() => onChange(toggleValue(value, option.value))}
          >
            {active && <Check size={15} />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function ProfessorSearchBox({
  label,
  selectedId,
  selectedLabel,
  onSelect,
  excludeId,
}: {
  label: string;
  selectedId: string;
  selectedLabel: string;
  onSelect: (lecturer: Lecturer) => void;
  excludeId?: string;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const trimmedQuery = query.trim();
  const lecturersQuery = useQuery({
    queryKey: ['compare-professor-search', trimmedQuery],
    queryFn: () => api.getLecturers(trimmedQuery, 1, 20),
    enabled: trimmedQuery.length > 0,
  });
  const filtered = (lecturersQuery.data?.items ?? []).filter((lecturer) => lecturer.id !== excludeId);
  const showDropdown = open && trimmedQuery.length > 0;

  return (
    <div className="space-y-2">
      <span className="text-sm font-black text-ink">{label}</span>
      <div className="relative">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-3.5 text-muted" size={18} />
          <Input
            className="pl-11"
            value={selectedLabel || query}
            placeholder="Tìm tên giảng viên, khoa/bộ môn hoặc trường"
            onFocus={() => {
              if (trimmedQuery) setOpen(true);
            }}
            onBlur={() => {
              window.setTimeout(() => setOpen(false), 120);
            }}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(Boolean(event.target.value.trim()));
              if (selectedId) onSelect({ id: '', name: '', department: '', universityId: '', universityName: '' });
            }}
          />
        </div>
        {showDropdown && (
          <div className="absolute left-0 right-0 top-[58px] z-40 max-h-64 overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-lift">
            {lecturersQuery.isLoading && <p className="p-3 text-sm font-semibold text-muted">Đang tải giảng viên...</p>}
            {lecturersQuery.isError && <p className="p-3 text-sm font-semibold text-red-700">{getApiErrorMessage(lecturersQuery.error)}</p>}
            {!lecturersQuery.isLoading && !lecturersQuery.isError && filtered.length === 0 && (
              <p className="p-3 text-sm font-semibold text-muted">Không tìm thấy giảng viên. Hãy nhập cụ thể hơn.</p>
            )}
            {filtered.map((lecturer) => (
              <button
                type="button"
                className={cn(
                  'block w-full rounded-xl px-3 py-3 text-left transition',
                  lecturer.id === selectedId ? 'bg-ink text-white' : 'text-ink hover:bg-[#f2f2ef]'
                )}
                key={lecturer.id}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onSelect(lecturer);
                  setQuery('');
                  setOpen(false);
                }}
              >
                <span className="block text-sm font-black">{lecturer.name}</span>
                <span className={cn('mt-1 block text-xs font-semibold', lecturer.id === selectedId ? 'text-white/75' : 'text-muted')}>
                  {lecturer.department} - {lecturer.universityName}
                </span>
              </button>
            ))}
          </div>
        )}
        {!selectedId && !query && (
          <p className="mt-2 text-xs font-semibold text-muted">Nhập để tìm giảng viên.</p>
        )}
      </div>
    </div>
  );
}

function ReviewEvidenceStat({ name, stats, courseCode }: { name: string; stats: LecturerComparePerson['stats']; courseCode: string }) {
  const hasCourseFilter = Boolean(courseCode.trim());
  const matchedCount = stats.courseMatchedReviewCount;
  const otherCount = stats.otherReviewCount ?? 0;

  return (
    <div className="rounded-2xl border border-line bg-[#f7f7f4] p-3">
      <p className="text-xs uppercase tracking-[0.14em] text-muted">{name}</p>
      <p className="mt-1 text-2xl font-black text-ink">{stats.reviewCount}</p>
      <p className="text-xs text-muted">tổng đánh giá đã phân tích</p>
      {hasCourseFilter && (
        <p className="mt-2 text-xs font-semibold leading-5 text-charcoal">
          {matchedCount ?? 0} đánh giá khớp {courseCode.trim()}, {otherCount} đánh giá khác dùng để nhận diện xu hướng chung
        </p>
      )}
    </div>
  );
}

export function CompareLecturersPage() {
  const [searchParams] = useSearchParams();
  const [professorAId, setProfessorAId] = useState(searchParams.get('professorA') ?? '');
  const [professorALabel, setProfessorALabel] = useState('');
  const [professorBId, setProfessorBId] = useState('');
  const [professorBLabel, setProfessorBLabel] = useState('');
  const [goals, setGoals] = useState<CompareGoal[]>(['HIGH_GRADE']);
  const [courseCode, setCourseCode] = useState('');
  const [workload, setWorkload] = useState<CompareWorkload>('MEDIUM');
  const [styles, setStyles] = useState<CompareStyle[]>(['RELAXED']);
  const [priorities, setPriorities] = useState<ComparePriority[]>(['PROCESS']);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const initialProfessorQuery = useQuery({
    queryKey: ['compare-initial-professor', professorAId],
    queryFn: () => api.getLecturer(professorAId),
    enabled: Boolean(professorAId && !professorALabel),
  });

  useEffect(() => {
    if (initialProfessorQuery.data && !professorALabel) {
      setProfessorALabel(initialProfessorQuery.data.name);
    }
  }, [initialProfessorQuery.data, professorALabel]);

  const compareMutation = useMutation({
    mutationFn: (payload: LecturerComparePayload) => api.compareLecturers(payload),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFormError('');

    if (!professorAId || !professorBId) {
      setFormError('Vui lòng chọn hai giảng viên.');
      return;
    }

    if (professorAId === professorBId) {
      setFormError('Vui lòng chọn hai giảng viên khác nhau.');
      return;
    }

    compareMutation.mutate({
      professorAId,
      professorBId,
      goals,
      courseCode,
      workload,
      styles,
      priorities,
      notes,
    });
  };

  const result = compareMutation.data?.result;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="editorial-eyebrow">So sánh</p>
          <h1 className="page-title mt-3">So sánh giảng viên</h1>
          <p className="mt-3 max-w-2xl text-charcoal">
            Chọn hai giảng viên, mô tả điều bạn quan tâm, rồi nhận gợi ý dựa trên điểm số và nội dung đánh giá.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-3 text-sm font-bold text-charcoal">
          <BrainCircuit size={17} />
          So sánh thông minh
        </div>
      </div>

      <form className="grid gap-6 rounded-[28px] border border-line bg-white p-5 shadow-soft lg:grid-cols-[minmax(0,1fr)_360px]" onSubmit={submit}>
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <ProfessorSearchBox
              label="Giảng viên A"
              selectedId={professorAId}
              selectedLabel={professorALabel}
              excludeId={professorBId}
              onSelect={(lecturer) => {
                setProfessorAId(lecturer.id);
                setProfessorALabel(lecturer.name);
              }}
            />
            <ProfessorSearchBox
              label="Giảng viên B"
              selectedId={professorBId}
              selectedLabel={professorBLabel}
              excludeId={professorAId}
              onSelect={(lecturer) => {
                setProfessorBId(lecturer.id);
                setProfessorBLabel(lecturer.name);
              }}
            />
          </div>

          <div className="space-y-3">
            <p className="text-sm font-black text-ink">Mục tiêu</p>
            <OptionPills options={goalOptions} value={goals} onChange={setGoals} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm font-black text-ink">Mã môn</span>
              <Input placeholder="Không bắt buộc, ví dụ CS101" value={courseCode} onChange={(event) => setCourseCode(event.target.value)} />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-black text-ink">Mức chịu khối lượng học</span>
              <select
                className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-ink outline-none transition focus:border-ink focus:ring-4 focus:ring-black/5"
                value={workload}
                onChange={(event) => setWorkload(event.target.value as CompareWorkload)}
              >
                {workloadOptions.map((option) => (
                  <option value={option.value} key={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-black text-ink">Phong cách học phù hợp</p>
            <OptionPills options={styleOptions} value={styles} onChange={setStyles} />
          </div>

          <div className="space-y-3">
            <p className="text-sm font-black text-ink">Ưu tiên</p>
            <OptionPills options={priorityOptions} value={priorities} onChange={setPriorities} />
          </div>

          <label className="block space-y-2">
            <span className="text-sm font-black text-ink">Ghi chú cá nhân</span>
            <Textarea
              rows={4}
              placeholder="Nói về lịch học, điểm yếu, mục tiêu điểm số hoặc kiểu lớp bạn thích."
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </label>
        </div>

        <aside className="flex flex-col justify-between gap-5 rounded-2xl border border-line bg-[#f7f7f4] p-5">
          <div className="space-y-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-ink text-white">
              <WandSparkles size={21} />
            </div>
            <h2 className="text-2xl font-black text-ink">Sẵn sàng so sánh</h2>
            <p className="text-sm font-semibold leading-6 text-charcoal">
              Kết quả dùng điểm đánh giá, độ khó, tỷ lệ muốn học lại, thẻ mô tả, nội dung review và ưu tiên của bạn.
            </p>
          </div>
          <div className="space-y-3">
            {(formError || compareMutation.isError) && (
              <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                {formError || getApiErrorMessage(compareMutation.error)}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={compareMutation.isPending}>
              <BrainCircuit size={17} />
              {compareMutation.isPending ? 'Đang phân tích...' : 'So sánh'}
            </Button>
          </div>
        </aside>
      </form>

      {result && compareMutation.data && (
        <div className="space-y-6">
          <Card className="shadow-soft">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="editorial-eyebrow">Dữ liệu tham chiếu</p>
                <h2 className="mt-2 text-xl font-black tracking-tight text-ink">Dữ liệu dùng cho lần so sánh này</h2>
                <p className="mt-2 text-sm font-semibold leading-6 text-charcoal">
                  Tiêu chí được tạo từ các đánh giá đã hiển thị: đánh giá khớp mã môn được ưu tiên cho lời khuyên theo môn, còn đánh giá khác dùng để nhận diện phong cách dạy, cách chấm điểm và độ uy tín chung.
                </p>
              </div>
              <div className="grid gap-2 text-sm font-bold text-charcoal sm:grid-cols-2 md:min-w-80">
                <ReviewEvidenceStat name={compareMutation.data.professorA.name} stats={compareMutation.data.professorA.stats} courseCode={courseCode} />
                <ReviewEvidenceStat name={compareMutation.data.professorB.name} stats={compareMutation.data.professorB.stats} courseCode={courseCode} />
              </div>
            </div>
            {(compareMutation.data.professorA.stats.reviewCount < 3 || compareMutation.data.professorB.stats.reviewCount < 3) && (
              <div className="mt-4 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold leading-6 text-amber-900">
                <AlertTriangle className="mt-0.5 shrink-0" size={18} />
                <p>
                  Ít nhất một giảng viên có dưới 3 đánh giá. Hãy xem kết quả là tín hiệu tham khảo, đặc biệt với khối lượng học, cách chấm điểm và phong cách tương tác.
                </p>
              </div>
            )}
            {courseCode.trim() && ((compareMutation.data.professorA.stats.courseMatchedReviewCount ?? 0) < 2 || (compareMutation.data.professorB.stats.courseMatchedReviewCount ?? 0) < 2) && (
              <div className="mt-4 flex gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm font-semibold leading-6 text-blue-900">
                <AlertTriangle className="mt-0.5 shrink-0" size={18} />
                <p>
                  Dữ liệu theo mã môn còn ít cho ít nhất một giảng viên. Phân tích vẫn dùng các đánh giá khác để suy luận về tính cách, tương tác và cách chấm điểm chung.
                </p>
              </div>
            )}
          </Card>

          <Card className="overflow-hidden p-0 shadow-soft">
            <div className="grid grid-cols-[1.2fr_1fr_1fr_.7fr] border-b border-line bg-[#f7f7f4] text-sm font-black text-ink">
              <div className="p-4">Tiêu chí</div>
              <div className="p-4">{compareMutation.data.professorA.name}</div>
              <div className="p-4">{compareMutation.data.professorB.name}</div>
              <div className="p-4">Phù hợp hơn</div>
            </div>
            {result.quickCompare.map((row) => (
              <div className="grid grid-cols-[1.2fr_1fr_1fr_.7fr] border-b border-line text-sm last:border-b-0" key={row.criterion}>
                <div className="p-4 font-black text-ink">{row.criterion}</div>
                <div className="p-4 font-semibold text-charcoal">{row.professorA}</div>
                <div className="p-4 font-semibold text-charcoal">{row.professorB}</div>
                <div className="p-4 font-black text-ink">{row.winner === 'TIE' ? 'Hòa' : `GV ${row.winner}`}</div>
              </div>
            ))}
          </Card>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <Card className="shadow-soft">
              <p className="editorial-eyebrow">Nhận xét</p>
              <p className="mt-4 text-base font-semibold leading-8 text-charcoal">{result.narrative}</p>
            </Card>

            <Card className="border-ink bg-ink text-white shadow-soft">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-ink">
                  <Trophy size={22} />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/65">Kết luận</p>
                  <h2 className="text-2xl font-black">{result.verdict.recommendedProfessorName}</h2>
                </div>
              </div>
              <div className="mt-5 rounded-2xl bg-white/10 p-4">
                <p className="text-sm font-bold text-white/70">Điểm phù hợp</p>
                <p className="mt-1 text-4xl font-black">{result.verdict.fitScore}%</p>
              </div>
              <div className="mt-5 space-y-3">
                <p className="text-sm font-black">Lý do chính</p>
                {result.verdict.reasons.map((reason) => (
                  <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm font-semibold" key={reason}>{reason}</p>
                ))}
              </div>
              {result.verdict.cautions.length > 0 && (
                <div className="mt-5 space-y-3">
                  <p className="text-sm font-black">Lưu ý</p>
                  {result.verdict.cautions.map((caution) => (
                    <p className="rounded-2xl border border-white/15 px-4 py-3 text-sm font-semibold text-white/80" key={caution}>{caution}</p>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
