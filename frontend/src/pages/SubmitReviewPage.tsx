import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Search, ShieldCheck, Star } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { tags } from '../data/mockData';
import { api, getApiErrorMessage } from '../services/api';
import { getDeviceVisitorId } from '../services/deviceFingerprint';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Select, Textarea } from '../components/ui/Input';
const semesterOptions = ['Học kỳ 1', 'Học kỳ 2', 'Học kỳ hè'] as const;
// Grade cho phép bỏ trống, nếu nhập thì phải là số trong thang 0-10.
const optionalNumericGrade = z.string()
  .trim()
  .optional()
  .refine((value) => !value || /^\d+(\.\d{1,2})?$/.test(value), 'Điểm phải là số')
  .refine((value) => !value || Number(value) >= 0, 'Điểm tối thiểu là 0')
  .refine((value) => !value || Number(value) <= 10, 'Điểm tối đa là 10');

// Schema validate toàn bộ form trước khi gửi review.
const formSchema = z.object({ professorId:z.string().min(1,'Vui lòng chọn giảng viên'), universityId:z.string().min(1, 'Vui lòng chọn trường'), courseCode:z.string().min(2,'Vui lòng nhập mã môn'), semester:z.enum(semesterOptions), rating:z.coerce.number().int().min(1).max(5), difficulty:z.coerce.number().int().min(1).max(5), wouldTakeAgain:z.enum(['Yes','No']), attendance:z.enum(['Mandatory','Optional','Not required']), textbook:z.enum(['Required','Recommended','Not used']), grade:optionalNumericGrade, content:z.string().min(10,'Vui lòng viết ít nhất 10 ký tự'), tags:z.array(z.string()).min(1,'Vui lòng chọn ít nhất một thẻ') });
// deviceId được thêm ngay lúc submit, không để user nhập.
const submitSchema = formSchema.extend({ deviceId:z.string().min(16) });
type ReviewSchemaValues = z.input<typeof formSchema>;

export function SubmitReviewPage() {
  const [params] = useSearchParams();
  // Search trường theo kiểu type-ahead để không phải kéo một select quá dài.
  const [universitySearch, setUniversitySearch] = useState('');
  const [selectedUniversityLabel, setSelectedUniversityLabel] = useState('');
  const [universityDropdownOpen, setUniversityDropdownOpen] = useState(false);
  // Search professor phụ thuộc vào trường đã chọn.
  const [lecturerSearch, setLecturerSearch] = useState('');
  const [selectedLecturerLabel, setSelectedLecturerLabel] = useState('');
  const [lecturerDropdownOpen, setLecturerDropdownOpen] = useState(false);
  // Gợi ý course dựa trên review cũ của professor đó.
  const [courseSearch, setCourseSearch] = useState('');
  const [courseDropdownOpen, setCourseDropdownOpen] = useState(false);
  // React Hook Form giữ dữ liệu chính, còn state ở trên chỉ phục vụ UI search/dropdown.
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<ReviewSchemaValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      professorId: params.get('professor') ?? '',
      universityId: '',
      semester: 'Học kỳ 1',
      rating: 5,
      difficulty: 3,
      wouldTakeAgain: 'Yes',
      attendance: 'Optional',
      textbook: 'Recommended',
      tags: [],
    },
  });
  // Watch các field cần ảnh hưởng đến UI khác.
  const selected = watch('tags') || [];
  const universityId = watch('universityId');
  const lecturerId = watch('professorId');
  const rating = Number(watch('rating') || 0);
  const difficulty = Number(watch('difficulty') || 0);
  // Chỉ gọi API khi người dùng đã bắt đầu gõ tên trường.
  const universitiesQuery = useQuery({
    queryKey: ['universities-for-review', universitySearch],
    queryFn: () => api.getUniversityList(universitySearch, 1, 20),
    enabled: universityDropdownOpen && universitySearch.trim().length > 0,
  });
  // Chỉ tìm professor sau khi đã chọn trường để kết quả đỡ nhiễu.
  const lecturersQuery = useQuery({
    queryKey: ['lecturers-for-review', universityId, lecturerSearch],
    queryFn: () => api.getLecturers(lecturerSearch, 1, 20, universityId),
    enabled: Boolean(universityId && lecturerSearch.trim().length > 0),
  });
  const courseSuggestionsQuery = useQuery({
    queryKey: ['course-suggestions', lecturerId, courseSearch],
    queryFn: () => api.getCourseSuggestions(lecturerId, courseSearch),
    enabled: Boolean(lecturerId && courseSearch.trim().length > 0),
  });
  const courseSuggestions = courseSuggestionsQuery.data ?? [];
  // Chỉ mở dropdown course khi có dữ liệu thật để tránh panel rỗng.
  const showCourseDropdown = Boolean(
    lecturerId &&
      courseDropdownOpen &&
      courseSearch.trim().length > 0 &&
      courseSuggestions.length > 0
  );
  const mutation = useMutation({ mutationFn: api.submitReview, onSuccess: () => reset() });

  // Đổi trường thì professor/course cũ không còn chắc đúng nữa, nên reset lại.
  useEffect(() => {
    setValue('professorId', '');
    setLecturerSearch('');
    setSelectedLecturerLabel('');
    setLecturerDropdownOpen(false);
    setCourseSearch('');
    setCourseDropdownOpen(false);
    setValue('courseCode', '');
  }, [setValue, universityId]);

  // Đổi professor thì course code cũng cần nhập/chọn lại.
  useEffect(() => {
    setCourseSearch('');
    setCourseDropdownOpen(false);
    setValue('courseCode', '');
  }, [lecturerId, setValue]);

  return (
    <div className="mx-auto max-w-3xl space-y-7">
      <div>
        <p className="editorial-eyebrow">Đóng góp</p>
        <h1 className="page-title mt-3">Gửi đánh giá ẩn danh</h1>
        <p className="mt-3 text-charcoal">Không cần đăng nhập. Hãy viết trung thực, cụ thể và tôn trọng.</p>
      </div>
      <Card>
        <form onSubmit={handleSubmit(async (values) => {
          // Fingerprint giúp anonymous review vẫn có thể edit/report hợp lý.
          const deviceId = await getDeviceVisitorId();
          mutation.mutate(submitSchema.parse({ ...values, deviceId }));
        })} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Trường">
              <div className="relative">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-3.5 text-muted" size={18} />
                  <Input
                    className="pl-11"
                    placeholder="Tìm tên trường"
                    // Khi đã chọn trường thì input hiển thị label, không hiển thị query rỗng.
                    value={selectedUniversityLabel || universitySearch}
                    onFocus={() => {
                      if (universitySearch.trim()) setUniversityDropdownOpen(true);
                    }}
                    onChange={(event) => {
                      // Gõ lại tên trường nghĩa là bỏ lựa chọn cũ.
                      setValue('universityId', '', { shouldValidate: true });
                      setSelectedUniversityLabel('');
                      setUniversitySearch(event.target.value);
                      setUniversityDropdownOpen(Boolean(event.target.value.trim()));
                    }}
                  />
                </div>
                {/* Dropdown kết quả trường, cùng pattern với professor selection. */}
                {universityDropdownOpen && universitySearch.trim().length > 0 && (
                  <div className="absolute left-0 right-0 top-[58px] z-50 max-h-64 overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-lift">
                    {universitiesQuery.isLoading && <p className="p-3 text-sm font-semibold text-muted">Đang tải danh sách trường...</p>}
                    {universitiesQuery.isError && <p className="p-3 text-sm font-semibold text-red-700">{getApiErrorMessage(universitiesQuery.error)}</p>}
                    {!universitiesQuery.isLoading && universitiesQuery.data?.items.length === 0 && (
                      <p className="p-3 text-sm font-semibold text-muted">Không tìm thấy trường. Hãy nhập cụ thể hơn.</p>
                    )}
                    {universitiesQuery.data?.items.map((university) => (
                      <button
                        type="button"
                        className={`block w-full rounded-xl px-3 py-3 text-left transition ${
                          universityId === university.id ? 'bg-ink text-white' : 'text-ink hover:bg-[#f2f2ef]'
                        }`}
                        key={university.id}
                        onClick={() => {
                          // Lưu id vào form, còn tên trường chỉ dùng để hiển thị trên input.
                          setValue('universityId', university.id, { shouldValidate: true });
                          setSelectedUniversityLabel(university.name);
                          setUniversitySearch('');
                          setUniversityDropdownOpen(false);
                        }}
                      >
                        <span className="block text-sm font-black">{university.name}</span>
                        <span className={`mt-1 block text-xs font-semibold ${universityId === university.id ? 'text-white/75' : 'text-muted'}`}>
                          {university.address || university.city || 'Chưa có địa chỉ'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {!universityId && !universitySearch && (
                  <p className="mt-2 text-xs font-semibold text-muted">Nhập để tìm trường.</p>
                )}
              </div>
              {universitiesQuery.isError && (
                <span className="mt-2 block text-sm font-medium text-red-700">
                  {getApiErrorMessage(universitiesQuery.error)}
                </span>
              )}
            </Field>
            <Field label="Giảng viên" error={errors.professorId?.message}>
              <div className="relative">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-3.5 text-muted" size={18} />
                  <Input
                    className="pl-11"
                    disabled={!universityId}
                    placeholder={universityId ? 'Tìm tên giảng viên hoặc khoa/bộ môn' : 'Chọn trường trước'}
                    // Sau khi chọn professor thì giữ tên professor trong ô input.
                    value={selectedLecturerLabel || lecturerSearch}
                    onFocus={() => {
                      if (universityId && lecturerSearch.trim()) setLecturerDropdownOpen(true);
                    }}
                    onChange={(event) => {
                      // Gõ lại professor thì bỏ professorId cũ để tránh submit nhầm.
                      setValue('professorId', '', { shouldValidate: true });
                      setSelectedLecturerLabel('');
                      setLecturerSearch(event.target.value);
                      setLecturerDropdownOpen(Boolean(event.target.value.trim()));
                    }}
                  />
                </div>
                {/* Dropdown professor chỉ hiện trong phạm vi trường đã chọn. */}
                {universityId && lecturerDropdownOpen && (
                  <div className="absolute left-0 right-0 top-[58px] z-40 max-h-64 overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-lift">
                    {lecturersQuery.isLoading && <p className="p-3 text-sm font-semibold text-muted">Đang tải giảng viên...</p>}
                    {lecturersQuery.isError && <p className="p-3 text-sm font-semibold text-red-700">{getApiErrorMessage(lecturersQuery.error)}</p>}
                    {!lecturersQuery.isLoading && lecturersQuery.data?.items.length === 0 && (
                      <p className="p-3 text-sm font-semibold text-muted">Không tìm thấy giảng viên. Hãy nhập cụ thể hơn.</p>
                    )}
                    {lecturersQuery.data?.items.map((lecturer) => (
                      <button
                        type="button"
                        className={`block w-full rounded-xl px-3 py-3 text-left transition ${
                          lecturerId === lecturer.id ? 'bg-ink text-white' : 'text-ink hover:bg-[#f2f2ef]'
                        }`}
                        key={lecturer.id}
                        onClick={() => {
                          // professorId là lecturer id trong DB, tên chỉ để hiển thị.
                          setValue('professorId', lecturer.id, { shouldValidate: true });
                          setSelectedLecturerLabel(lecturer.name);
                          setLecturerSearch('');
                          setLecturerDropdownOpen(false);
                        }}
                      >
                        <span className="block text-sm font-black">{lecturer.name}</span>
                        <span className={`mt-1 block text-xs font-semibold ${lecturerId === lecturer.id ? 'text-white/75' : 'text-muted'}`}>
                          {lecturer.department}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {universityId && !lecturerId && !lecturerSearch && (
                  <p className="mt-2 text-xs font-semibold text-muted">Nhập để tìm giảng viên trong trường đã chọn.</p>
                )}
              </div>
            </Field>
            <Field label="Mã môn" error={errors.courseCode?.message}>
              <div className="relative">
                <Input
                  disabled={!lecturerId}
                  placeholder={lecturerId ? 'Nhập mã môn, ví dụ CS 180' : 'Chọn giảng viên trước'}
                  value={courseSearch}
                  onFocus={() => {
                    if (lecturerId && courseSearch.trim() && courseSuggestions.length > 0) setCourseDropdownOpen(true);
                  }}
                  onBlur={() => {
                    // Delay nhẹ để click vào suggestion kịp chạy trước khi dropdown đóng.
                    window.setTimeout(() => setCourseDropdownOpen(false), 120);
                  }}
                  onChange={(event) => {
                    // Course cho phép nhập tự do, suggestion chỉ là hỗ trợ.
                    setCourseSearch(event.target.value);
                    setValue('courseCode', event.target.value, { shouldValidate: true });
                    setCourseDropdownOpen(Boolean(event.target.value.trim()));
                  }}
                />
                {showCourseDropdown && (
                  <div className="absolute left-0 right-0 top-[58px] z-30 max-h-56 overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-lift">
                    {courseSuggestions.map((course) => (
                      <button
                        type="button"
                        className="block w-full rounded-xl px-3 py-3 text-left text-ink transition hover:bg-[#f2f2ef]"
                        key={course.normalized}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                          setCourseSearch(course.courseCode);
                          setValue('courseCode', course.courseCode, { shouldValidate: true });
                          setCourseDropdownOpen(false);
                        }}
                      >
                        <span className="block text-sm font-black">{course.courseCode}</span>
                        <span className="mt-1 block text-xs font-semibold text-muted">Tương ứng {course.normalized}</span>
                      </button>
                    ))}
                  </div>
                )}
                {lecturerId && !courseSearch && (
                  <p className="mt-2 text-xs font-semibold text-muted">Nhập để tìm môn đã từng được đánh giá, hoặc nhập mã môn mới.</p>
                )}
              </div>
            </Field>
            <Field label="Học kỳ">
              <Select {...register('semester')}>
                {semesterOptions.map((semester) => (
                  <option key={semester} value={semester}>
                    {semester}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Điểm đánh giá" error={errors.rating?.message}>
              <StarRating value={rating} onChange={(value) => setValue('rating', value, { shouldValidate: true })} />
            </Field>
            <Field label="Độ khó" error={errors.difficulty?.message}>
              <StarRating value={difficulty} onChange={(value) => setValue('difficulty', value, { shouldValidate: true })} />
            </Field>
            <Field label="Muốn học lại">
              <Select {...register('wouldTakeAgain')}>
                <option value="Yes">Có</option>
                <option value="No">Không</option>
              </Select>
            </Field>
            <Field label="Điểm danh">
              <Select {...register('attendance')}>
                <option value="Mandatory">Bắt buộc</option>
                <option value="Optional">Không bắt buộc hoàn toàn</option>
                <option value="Not required">Không cần</option>
              </Select>
            </Field>
            <Field label="Giáo trình">
              <Select {...register('textbook')}>
                <option value="Required">Bắt buộc</option>
                <option value="Recommended">Nên có</option>
                <option value="Not used">Không dùng</option>
              </Select>
            </Field>
          </div>
          <Field label="Điểm nhận được (không bắt buộc)" error={errors.grade?.message}>
            <Input
              inputMode="decimal"
              placeholder="8.5"
              type="text"
              {...register('grade')}
            />
          </Field>
          <Field label="Nội dung đánh giá" error={errors.content?.message}>
            <Textarea rows={6} placeholder="Sinh viên khóa sau nên biết điều gì?" {...register('content')} />
          </Field>
          <div>
            <p className="mb-3 font-bold text-ink">Thẻ mô tả</p>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <button
                  type="button"
                  key={tag}
                  onClick={() => setValue('tags', selected.includes(tag) ? selected.filter((item) => item !== tag) : [...selected, tag])}
                  className={`rounded-full border px-3 py-2 text-sm font-semibold transition ${
                    selected.includes(tag)
                      ? 'border-ink bg-ink text-white'
                      : 'border-line bg-[#f5f5f2] text-charcoal hover:border-neutral-300 hover:bg-white'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
            {errors.tags && <p className="mt-2 text-sm font-medium text-red-700">{errors.tags.message}</p>}
          </div>
          <div className="rounded-[24px] border border-line bg-[#f5f5f2] p-4 text-sm font-medium leading-6 text-charcoal">
            <ShieldCheck className="mr-2 inline" size={17} /> Không đưa thông tin riêng tư, đe dọa, xúc phạm hoặc chi tiết có thể lộ danh tính.
          </div>
          {mutation.isSuccess && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
              Đã gửi đánh giá thành công.
            </div>
          )}
          {mutation.isError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              {getApiErrorMessage(mutation.error)}
            </div>
          )}
          <Button disabled={mutation.isPending}>{mutation.isPending ? 'Đang gửi...' : 'Gửi đánh giá ẩn danh'}</Button>
        </form>
      </Card>
    </div>
  );
}

function StarRating({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div className="flex h-[50px] items-center gap-2 rounded-2xl border border-line bg-white px-4">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          type="button"
          key={star}
          className="text-ink transition hover:scale-110"
          onClick={() => onChange(star)}
          aria-label={`${star} sao`}
        >
          <Star fill={star <= value ? 'currentColor' : 'none'} size={24} />
        </button>
      ))}
      <span className="ml-2 text-sm font-black text-ink">{value}/5</span>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-charcoal">{label}</span>
      {children}
      {error && <span className="mt-2 block text-sm font-medium text-red-700">{error}</span>}
    </label>
  );
}
