import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, GraduationCap, Search, Send } from 'lucide-react';
import { FormEvent, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Textarea } from '../components/ui/Input';
import { api, getApiErrorMessage } from '../services/api';
import { AddRequestPayload, AddRequestType } from '../types';

type UniversityForm = {
  universityName: string;
  address: string;
  note: string;
};

type LecturerForm = {
  lecturerName: string;
  department: string;
  universityId: string;
  note: string;
};

// Form thêm trường: chỉ giữ những field user cần nhập.
const emptyUniversityForm: UniversityForm = {
  universityName: '',
  address: '',
  note: '',
};

// Form thêm professor: bắt buộc phải chọn trường có sẵn.
const emptyLecturerForm: LecturerForm = {
  lecturerName: '',
  department: '',
  universityId: '',
  note: '',
};

export function RequestAddPage() {
  const queryClient = useQueryClient();
  // Tab hiện tại của form: mặc định mở request professor vì đây là case thường dùng hơn.
  const [type, setType] = useState<AddRequestType>('LECTURER');
  // State tách riêng để chuyển tab không làm lẫn dữ liệu hai form.
  const [universityForm, setUniversityForm] = useState<UniversityForm>(emptyUniversityForm);
  const [lecturerForm, setLecturerForm] = useState<LecturerForm>(emptyLecturerForm);
  const [universitySearch, setUniversitySearch] = useState('');
  const [selectedUniversityLabel, setSelectedUniversityLabel] = useState('');
  const [universityDropdownOpen, setUniversityDropdownOpen] = useState(false);
  // Message hiển thị dưới form sau khi submit.
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Danh sách trường tìm theo chữ user gõ khi request thêm professor mới.
  const universitiesQuery = useQuery({
    queryKey: ['request-university-options', universitySearch],
    queryFn: () => api.getUniversityList(universitySearch, 1, 20),
    enabled: universityDropdownOpen && universitySearch.trim().length > 0,
  });

  // Gửi request lên admin queue, chưa tạo professor/trường ngay.
  const mutation = useMutation({
    mutationFn: (payload: AddRequestPayload) => api.createAddRequest(payload),
    onSuccess: () => {
      setError('');
      setSuccess('Đã gửi yêu cầu. Quản trị viên sẽ duyệt trước khi mục này xuất hiện trong tìm kiếm.');
      setUniversityForm(emptyUniversityForm);
      setLecturerForm(emptyLecturerForm);
      setUniversitySearch('');
      setSelectedUniversityLabel('');
      setUniversityDropdownOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-add-requests'] });
    },
    onError: (err) => {
      setSuccess('');
      setError(getApiErrorMessage(err));
    },
  });

  const handleUniversitySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Validate nhẹ ở client để user thấy lỗi ngay, backend vẫn validate lại.
    if (!universityForm.universityName.trim()) {
      setError('Vui lòng nhập tên trường.');
      return;
    }
    // Backend nhận type để biết request này sẽ tạo University khi admin approve.
    mutation.mutate({
      type: 'UNIVERSITY',
      ...trimObject(universityForm),
    });
  };

  const handleLecturerSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Request giảng viên cần có trường để admin biết gắn hồ sơ vào đâu.
    if (!lecturerForm.lecturerName.trim() || !lecturerForm.department.trim() || !lecturerForm.universityId) {
      setError('Vui lòng nhập tên giảng viên, khoa/bộ môn và chọn trường.');
      return;
    }
    // Chỉ gửi request, chưa tạo professor thật trong catalog.
    mutation.mutate({
      type: 'LECTURER',
      ...trimObject(lecturerForm),
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <div>
        <p className="editorial-eyebrow">Yêu cầu thêm dữ liệu</p>
        <h1 className="page-title mt-3">Yêu cầu thêm trường hoặc giảng viên</h1>
        <p className="mt-3 max-w-2xl text-charcoal">
          Gửi những trường hoặc giảng viên còn thiếu để quản trị viên duyệt. Khi được duyệt, mục đó sẽ dùng được trong tìm kiếm và viết đánh giá.
        </p>
      </div>

      <div className="grid gap-3 rounded-[28px] border border-line bg-white p-2 shadow-soft sm:grid-cols-2">
        {/* Chuyển nhanh giữa hai loại request: thêm professor hoặc thêm trường. */}
        <button
          type="button"
          className={`flex items-center justify-center gap-2 rounded-[22px] px-4 py-4 text-sm font-black transition ${
            type === 'LECTURER' ? 'bg-ink text-white' : 'text-ink hover:bg-[#f2f2ef]'
          }`}
          onClick={() => {
            setType('LECTURER');
            setError('');
            setSuccess('');
          }}
        >
          <GraduationCap size={18} /> Giảng viên
        </button>
        <button
          type="button"
          className={`flex items-center justify-center gap-2 rounded-[22px] px-4 py-4 text-sm font-black transition ${
            type === 'UNIVERSITY' ? 'bg-ink text-white' : 'text-ink hover:bg-[#f2f2ef]'
          }`}
          onClick={() => {
            setType('UNIVERSITY');
            setError('');
            setSuccess('');
          }}
        >
          <Building2 size={18} /> Trường
        </button>
      </div>

      <Card>
        {/* Mỗi tab render một form riêng để field bắt buộc rõ ràng hơn. */}
        {type === 'LECTURER' ? (
          <form onSubmit={handleLecturerSubmit} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              {/* Tên professor admin sẽ dùng để tạo Lecturer record. */}
              <Field label="Tên giảng viên">
                <Input value={lecturerForm.lecturerName} onChange={(event) => setLecturerForm({ ...lecturerForm, lecturerName: event.target.value })} placeholder="Nhập họ tên giảng viên" required />
              </Field>
              {/* Department là field bắt buộc trong Lecturer hiện tại. */}
              <Field label="Khoa/bộ môn">
                <Input value={lecturerForm.department} onChange={(event) => setLecturerForm({ ...lecturerForm, department: event.target.value })} placeholder="Khoa hoặc bộ môn" required />
              </Field>
              {/* Giảng viên mới phải thuộc một trường đã có trong hệ thống. */}
              <Field label="Trường">
                <div className="relative">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-4 top-3.5 text-muted" size={18} />
                    <Input
                      className="pl-11"
                      value={selectedUniversityLabel || universitySearch}
                      onFocus={() => {
                        if (universitySearch.trim()) setUniversityDropdownOpen(true);
                      }}
                      onChange={(event) => {
                        setLecturerForm({ ...lecturerForm, universityId: '' });
                        setSelectedUniversityLabel('');
                        setUniversitySearch(event.target.value);
                        setUniversityDropdownOpen(Boolean(event.target.value.trim()));
                      }}
                      placeholder="Tìm tên trường"
                      required
                    />
                  </div>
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
                            lecturerForm.universityId === university.id ? 'bg-ink text-white' : 'text-ink hover:bg-[#f2f2ef]'
                          }`}
                          key={university.id}
                          onClick={() => {
                            setLecturerForm({ ...lecturerForm, universityId: university.id });
                            setSelectedUniversityLabel(university.name);
                            setUniversitySearch('');
                            setUniversityDropdownOpen(false);
                          }}
                        >
                          <span className="block text-sm font-black">{university.name}</span>
                          <span className={`mt-1 block text-xs font-semibold ${lecturerForm.universityId === university.id ? 'text-white/75' : 'text-muted'}`}>
                            {university.address || university.city || 'Chưa có địa chỉ'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  {!lecturerForm.universityId && !universitySearch && (
                    <p className="mt-2 text-xs font-semibold text-muted">Nhập để tìm trường.</p>
                  )}
                </div>
              </Field>
              {/* Ghi chú giúp admin kiểm chứng, không bắt buộc. */}
              <Field label="Ghi chú thêm">
                <Textarea className="min-h-28" value={lecturerForm.note} onChange={(event) => setLecturerForm({ ...lecturerForm, note: event.target.value })} placeholder="Môn học, cơ sở, hoặc thông tin giúp admin kiểm chứng" />
              </Field>
            </div>
            <SubmitState error={error} success={success} pending={mutation.isPending} />
          </form>
        ) : (
          <form onSubmit={handleUniversitySubmit} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              {/* Tên trường là field chính để admin tạo University. */}
              <Field label="Tên trường">
                <Input value={universityForm.universityName} onChange={(event) => setUniversityForm({ ...universityForm, universityName: event.target.value })} placeholder="Nhập tên đầy đủ của trường" required />
              </Field>
              {/* Địa chỉ không bắt buộc, nhưng có thì card trường đầy đủ hơn. */}
              <Field label="Địa chỉ">
                <Input value={universityForm.address} onChange={(event) => setUniversityForm({ ...universityForm, address: event.target.value })} placeholder="Thành phố hoặc cơ sở" />
              </Field>
              {/* Note dùng nội bộ cho admin khi duyệt request. */}
              <Field label="Ghi chú thêm">
                <Textarea className="min-h-28" value={universityForm.note} onChange={(event) => setUniversityForm({ ...universityForm, note: event.target.value })} placeholder="Thông tin admin nên kiểm chứng" />
              </Field>
            </div>
            <SubmitState error={error} success={success} pending={mutation.isPending} />
          </form>
        )}
      </Card>
    </div>
  );
}

// Wrapper nhỏ để label/input đồng bộ style trong cả hai form.
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-charcoal">{label}</span>
      {children}
    </label>
  );
}

// Gom trạng thái submit vào một chỗ để hai form dùng chung.
function SubmitState({ error, success, pending }: { error: string; success: string; pending: boolean }) {
  return (
    <div className="space-y-3">
      {error && <p className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
      {success && <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">{success}</p>}
      <Button disabled={pending} type="submit">
        <Send size={16} /> {pending ? 'Đang gửi...' : 'Gửi yêu cầu'}
      </Button>
    </div>
  );
}

// Trim toàn bộ field string trước khi gửi API, tránh lưu khoảng trắng thừa.
function trimObject<T extends Record<string, string>>(value: T): T {
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, item.trim()])) as T;
}
