import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, ClipboardList, Flag, GraduationCap, Pencil, Plus, Search, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Select } from '../components/ui/Input';
import { useAuthUser } from '../hooks/useAuthUser';
import { api, getApiErrorMessage } from '../services/api';
import { AddRequest, AddRequestStatus, Lecturer, ModerationReview, ReviewReport, University } from '../types';

type UniversityForm = { name: string; address: string; description: string };
type LecturerForm = {
  name: string;
  department: string;
  universityId: string;
};

const emptyUniversityForm: UniversityForm = { name: '', address: '', description: '' };
const emptyLecturerForm: LecturerForm = {
  name: '',
  department: '',
  universityId: '',
};

const pageSizeOptions = [10, 25, 50];
const sidePanelPageSize = 3;

function useDebouncedValue(value: string, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [delay, value]);

  return debounced;
}

export function AdminUniversitiesPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const user = useAuthUser();
  const [universityQuery, setUniversityQuery] = useState('');
  const [lecturerQuery, setLecturerQuery] = useState('');
  const debouncedUniversityQuery = useDebouncedValue(universityQuery);
  const debouncedLecturerQuery = useDebouncedValue(lecturerQuery);
  const [universityPage, setUniversityPage] = useState(1);
  const [lecturerPage, setLecturerPage] = useState(1);
  const [universityPageSize, setUniversityPageSize] = useState(10);
  const [lecturerPageSize, setLecturerPageSize] = useState(10);
  const [lecturerUniversityFilter, setLecturerUniversityFilter] = useState('');
  const [requestStatus, setRequestStatus] = useState<AddRequestStatus>('PENDING');
  const [reportPage, setReportPage] = useState(1);
  const [moderationPage, setModerationPage] = useState(1);
  const [requestPage, setRequestPage] = useState(1);
  const [universityForm, setUniversityForm] = useState<UniversityForm>(emptyUniversityForm);
  const [lecturerForm, setLecturerForm] = useState<LecturerForm>(emptyLecturerForm);
  const [editingUniversity, setEditingUniversity] = useState<University | null>(null);
  const [editingLecturer, setEditingLecturer] = useState<Lecturer | null>(null);
  const [universityError, setUniversityError] = useState('');
  const [lecturerError, setLecturerError] = useState('');

  const universitiesQuery = useQuery({
    queryKey: ['admin-universities', debouncedUniversityQuery, universityPage, universityPageSize],
    queryFn: () => api.getUniversityList(debouncedUniversityQuery, universityPage, universityPageSize),
    enabled: user?.role === 'ADMIN',
  });

  const lecturersQuery = useQuery({
    queryKey: ['admin-lecturers', debouncedLecturerQuery, lecturerPage, lecturerPageSize, lecturerUniversityFilter],
    queryFn: () => api.getLecturerList(debouncedLecturerQuery, lecturerPage, lecturerPageSize, lecturerUniversityFilter),
    enabled: user?.role === 'ADMIN',
  });

  const universityOptionsQuery = useQuery({
    queryKey: ['admin-university-options'],
    queryFn: () => api.getUniversityList('', 1, 100),
    enabled: user?.role === 'ADMIN',
  });

  const reportsQuery = useQuery({
    queryKey: ['admin-review-reports'],
    queryFn: api.getReviewReports,
    enabled: user?.role === 'ADMIN',
  });

  const moderationQuery = useQuery({
    queryKey: ['admin-moderation-reviews'],
    queryFn: api.getModerationReviews,
    enabled: user?.role === 'ADMIN',
  });

  const addRequestsQuery = useQuery({
    queryKey: ['admin-add-requests'],
    queryFn: () => api.getAddRequests(1, 100),
    enabled: user?.role === 'ADMIN',
  });

  const updateReportMutation = useMutation({
    mutationFn: ({ report, status }: { report: ReviewReport; status: ReviewReport['status'] }) =>
      api.updateReviewReportStatus(report.userId, report.reviewId, status),
    onSuccess: (items) => {
      queryClient.setQueryData(['admin-review-reports'], items);
    },
  });

  const updateModerationMutation = useMutation({
    mutationFn: ({ review, status }: { review: ModerationReview; status: ModerationReview['moderationStatus'] }) =>
      api.updateModerationReviewStatus(review.id, status),
    onSuccess: (items) => {
      queryClient.setQueryData(['admin-moderation-reviews'], items);
      queryClient.invalidateQueries({ queryKey: ['lecturer-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (reviewId: string) => api.deleteReview(reviewId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-review-reports'] });
      queryClient.invalidateQueries({ queryKey: ['admin-moderation-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['lecturer-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const updateAddRequestMutation = useMutation({
    mutationFn: ({ request, status }: { request: AddRequest; status: Exclude<AddRequestStatus, 'PENDING'> }) =>
      api.updateAddRequestStatus(request.id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-add-requests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-universities'] });
      queryClient.invalidateQueries({ queryKey: ['admin-lecturers'] });
      queryClient.invalidateQueries({ queryKey: ['browse-university-options'] });
      queryClient.invalidateQueries({ queryKey: ['landing-lecturers'] });
    },
  });

  const universities = universitiesQuery.data?.items ?? [];
  const universityOptions = useMemo(() => universityOptionsQuery.data?.items ?? universities, [universities, universityOptionsQuery.data?.items]);
  const reports = reportsQuery.data ?? [];
  const moderationReviews = moderationQuery.data ?? [];
  const requests = addRequestsQuery.data?.items ?? [];
  const filteredRequests = requests.filter((request) => request.status === requestStatus);
  const reportTotalPages = Math.max(1, Math.ceil(reports.length / sidePanelPageSize));
  const moderationTotalPages = Math.max(1, Math.ceil(moderationReviews.length / sidePanelPageSize));
  const requestTotalPages = Math.max(1, Math.ceil(filteredRequests.length / sidePanelPageSize));
  const pagedReports = reports.slice((reportPage - 1) * sidePanelPageSize, reportPage * sidePanelPageSize);
  const pagedModerationReviews = moderationReviews.slice((moderationPage - 1) * sidePanelPageSize, moderationPage * sidePanelPageSize);
  const pagedRequests = filteredRequests.slice((requestPage - 1) * sidePanelPageSize, requestPage * sidePanelPageSize);

  useEffect(() => {
    setUniversityPage(1);
  }, [debouncedUniversityQuery, universityPageSize]);

  useEffect(() => {
    setLecturerPage(1);
  }, [debouncedLecturerQuery, lecturerPageSize, lecturerUniversityFilter]);

  useEffect(() => {
    setReportPage(1);
  }, [reports.length]);

  useEffect(() => {
    setModerationPage(1);
  }, [moderationReviews.length]);

  useEffect(() => {
    setRequestPage(1);
  }, [requestStatus, filteredRequests.length]);

  const saveUniversityMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: universityForm.name.trim(),
        address: universityForm.address.trim(),
        description: universityForm.description.trim(),
      };

      return editingUniversity
        ? api.updateUniversity(editingUniversity.id, payload)
        : api.createUniversity(payload);
    },
    onSuccess: () => {
      setUniversityForm(emptyUniversityForm);
      setEditingUniversity(null);
      setUniversityError('');
      queryClient.invalidateQueries({ queryKey: ['admin-universities'] });
    },
    onError: (err) => setUniversityError(getApiErrorMessage(err)),
  });

  const deleteUniversityMutation = useMutation({
    mutationFn: (id: string) => api.deleteUniversity(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-universities'] });
    },
    onError: (err) => setUniversityError(getApiErrorMessage(err)),
  });

  const saveLecturerMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: lecturerForm.name.trim(),
        department: lecturerForm.department.trim(),
        universityId: lecturerForm.universityId,
      };

      return editingLecturer
        ? api.updateLecturer(editingLecturer.id, payload)
        : api.createLecturer(payload);
    },
    onSuccess: () => {
      setLecturerForm(emptyLecturerForm);
      setEditingLecturer(null);
      setLecturerError('');
      queryClient.invalidateQueries({ queryKey: ['admin-lecturers'] });
    },
    onError: (err) => setLecturerError(getApiErrorMessage(err)),
  });

  const deleteLecturerMutation = useMutation({
    mutationFn: (id: string) => api.deleteLecturer(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-lecturers'] });
    },
    onError: (err) => setLecturerError(getApiErrorMessage(err)),
  });

  const handleUniversitySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!universityForm.name.trim()) {
      setUniversityError('Vui lòng nhập tên trường.');
      return;
    }
    saveUniversityMutation.mutate();
  };

  const handleLecturerSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!lecturerForm.name.trim() || !lecturerForm.department.trim() || !lecturerForm.universityId) {
      setLecturerError('Vui lòng nhập tên giảng viên, khoa/bộ môn và trường.');
      return;
    }
    saveLecturerMutation.mutate();
  };

  const startUniversityEdit = (university: University) => {
    setEditingUniversity(university);
    setUniversityError('');
    setUniversityForm({
      name: university.name,
      address: university.address ?? university.city ?? '',
      description: university.description ?? '',
    });
  };

  const startLecturerEdit = (lecturer: Lecturer) => {
    setEditingLecturer(lecturer);
    setLecturerError('');
    setLecturerForm({
      name: lecturer.name,
      department: lecturer.department,
      universityId: lecturer.universityId,
    });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-line bg-[#fbfbf8] p-6 shadow-soft">
        <p className="editorial-eyebrow">Khu quản trị</p>
        <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_360px] lg:items-end">
          <div>
            <h1 className="page-title">Quản lý dữ liệu</h1>
            <p className="mt-3 max-w-2xl text-charcoal">
              Thêm trường, quản lý giảng viên và xử lý yêu cầu thêm mới từ người dùng.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="Trường" value={universitiesQuery.data?.total ?? 0} />
            <Stat label="Giảng viên" value={lecturersQuery.data?.total ?? 0} />
            <Stat label="Kiểm duyệt" value={moderationReviews.length + reports.length} />
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <main className="space-y-6">
          <ManagementPanel
            icon={<Building2 size={18} />}
            title={editingUniversity ? 'Sửa trường' : 'Thêm trường'}
            description="Tạo trường đang hoạt động để dùng cho đánh giá và hồ sơ giảng viên."
          >
            <form onSubmit={handleUniversitySubmit} className="grid gap-4 lg:grid-cols-3">
              <Field label="Tên">
                <Input value={universityForm.name} onChange={(event) => setUniversityForm({ ...universityForm, name: event.target.value })} placeholder="Tên trường" required />
              </Field>
              <Field label="Địa chỉ">
                <Input value={universityForm.address} onChange={(event) => setUniversityForm({ ...universityForm, address: event.target.value })} placeholder="Thành phố hoặc cơ sở" />
              </Field>
              <Field label="Mô tả">
                <Input value={universityForm.description} onChange={(event) => setUniversityForm({ ...universityForm, description: event.target.value })} placeholder="Ghi chú ngắn" />
              </Field>
              <FormActions
                error={universityError}
                editing={Boolean(editingUniversity)}
                pending={saveUniversityMutation.isPending}
                onCancel={() => {
                  setEditingUniversity(null);
                  setUniversityForm(emptyUniversityForm);
                  setUniversityError('');
                }}
              />
            </form>
          </ManagementPanel>

          <ManagementPanel
            icon={<UserPlus size={18} />}
            title={editingLecturer ? 'Sửa giảng viên' : 'Thêm giảng viên'}
            description="Thêm hồ sơ giảng viên với tên, khoa/bộ môn và trường."
          >
            <form onSubmit={handleLecturerSubmit} className="grid gap-4 lg:grid-cols-3">
              <Field label="Tên">
                <Input value={lecturerForm.name} onChange={(event) => setLecturerForm({ ...lecturerForm, name: event.target.value })} placeholder="Tên giảng viên" required />
              </Field>
              <Field label="Khoa/bộ môn">
                <Input value={lecturerForm.department} onChange={(event) => setLecturerForm({ ...lecturerForm, department: event.target.value })} placeholder="Khoa hoặc bộ môn" required />
              </Field>
              <Field label="Trường">
                <Select value={lecturerForm.universityId} onChange={(event) => setLecturerForm({ ...lecturerForm, universityId: event.target.value })} required>
                  <option value="">Chọn trường</option>
                  {universityOptions.map((university) => <option value={university.id} key={university.id}>{university.name}</option>)}
                </Select>
              </Field>
              <FormActions
                error={lecturerError}
                editing={Boolean(editingLecturer)}
                pending={saveLecturerMutation.isPending}
                onCancel={() => {
                  setEditingLecturer(null);
                  setLecturerForm(emptyLecturerForm);
                  setLecturerError('');
                }}
              />
            </form>
          </ManagementPanel>

          <section className="grid gap-6">
            <Directory
              title="Trường"
              icon={<Building2 size={18} />}
              query={universityQuery}
              onQueryChange={setUniversityQuery}
              isLoading={universitiesQuery.isLoading}
              error={universitiesQuery.isError ? getApiErrorMessage(universitiesQuery.error) : ''}
              total={universitiesQuery.data?.total ?? 0}
              page={universityPage}
              pageSize={universityPageSize}
              onPageChange={setUniversityPage}
              onPageSizeChange={setUniversityPageSize}
            >
              {universities.map((university) => (
                <RecordCard
                  key={university.id}
                  title={university.name}
                  subtitle={university.address || university.city || 'Chưa có địa chỉ'}
                  description={university.description}
                  onEdit={() => startUniversityEdit(university)}
                  columns={['Trường', 'Địa chỉ', 'Mô tả']}
                  onDelete={() => {
                    if (window.confirm(`Xóa ${university.name}?`)) {
                      deleteUniversityMutation.mutate(university.id);
                    }
                  }}
                  deletePending={deleteUniversityMutation.isPending}
                />
              ))}
            </Directory>

            <Directory
              title="Giảng viên"
              icon={<GraduationCap size={18} />}
              query={lecturerQuery}
              onQueryChange={setLecturerQuery}
              isLoading={lecturersQuery.isLoading}
              error={lecturersQuery.isError ? getApiErrorMessage(lecturersQuery.error) : ''}
              total={lecturersQuery.data?.total ?? 0}
              page={lecturerPage}
              pageSize={lecturerPageSize}
              onPageChange={setLecturerPage}
              onPageSizeChange={setLecturerPageSize}
              extraControl={
                <Select className="sm:w-64" value={lecturerUniversityFilter} onChange={(event) => setLecturerUniversityFilter(event.target.value)}>
                  <option value="">Tất cả trường</option>
                  {universityOptions.map((university) => <option value={university.id} key={university.id}>{university.name}</option>)}
                </Select>
              }
            >
              {lecturersQuery.data?.items.map((lecturer) => (
                <RecordCard
                  key={lecturer.id}
                  title={lecturer.name}
                  subtitle={lecturer.department}
                  description={lecturer.universityName}
                  onOpen={() => navigate(`/lecturers/${lecturer.id}`)}
                  onEdit={() => startLecturerEdit(lecturer)}
                  columns={['Giảng viên', 'Khoa/bộ môn', 'Trường']}
                  onDelete={() => {
                    if (window.confirm(`Xóa ${lecturer.name}?`)) {
                      deleteLecturerMutation.mutate(lecturer.id);
                    }
                  }}
                  deletePending={deleteLecturerMutation.isPending}
                />
              ))}
            </Directory>
          </section>
        </main>

        <aside className="space-y-4">
          <Card className="shadow-none">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} />
              <h2 className="text-lg font-black tracking-tight text-ink">Hàng chờ kiểm duyệt</h2>
            </div>
            {moderationQuery.isLoading && <p className="mt-5 text-sm font-semibold text-charcoal">Đang tải hàng chờ kiểm duyệt...</p>}
            {moderationQuery.isError && <p className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{getApiErrorMessage(moderationQuery.error)}</p>}
            {!moderationQuery.isLoading && !moderationQuery.isError && moderationReviews.length === 0 && (
              <p className="mt-5 rounded-2xl border border-line bg-white p-4 text-sm font-semibold text-muted">Không có đánh giá chờ kiểm duyệt.</p>
            )}
            <div className="mt-5 space-y-3">
              {pagedModerationReviews.map((review) => (
                <ModerationCard
                  key={review.id}
                  review={review}
                  pending={updateModerationMutation.isPending && updateModerationMutation.variables?.review.id === review.id}
                  deletePending={deleteReviewMutation.isPending && deleteReviewMutation.variables === review.id}
                  onStatusChange={(status) => updateModerationMutation.mutate({ review, status })}
                  onDelete={() => {
                    if (window.confirm('Xóa đánh giá kiểm duyệt này? Thao tác này không thể hoàn tác.')) {
                      deleteReviewMutation.mutate(review.id);
                    }
                  }}
                />
              ))}
            </div>
            {moderationReviews.length > 0 && (
              <SidePanelPager
                page={moderationPage}
                totalPages={moderationTotalPages}
                total={moderationReviews.length}
                pageSize={sidePanelPageSize}
                onPageChange={setModerationPage}
              />
            )}
          </Card>

          <Card className="shadow-none">
            <div className="flex items-center gap-2">
              <Flag size={18} />
              <h2 className="text-lg font-black tracking-tight text-ink">Báo cáo đánh giá</h2>
            </div>
            {reportsQuery.isLoading && <p className="mt-5 text-sm font-semibold text-charcoal">Đang tải báo cáo...</p>}
            {reportsQuery.isError && <p className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{getApiErrorMessage(reportsQuery.error)}</p>}
            {!reportsQuery.isLoading && !reportsQuery.isError && reports.length === 0 && (
              <p className="mt-5 rounded-2xl border border-line bg-white p-4 text-sm font-semibold text-muted">Chưa có báo cáo đánh giá.</p>
            )}
            <div className="mt-5 space-y-3">
              {pagedReports.map((report) => (
                <ReportCard
                  key={`${report.userId}-${report.reviewId}`}
                  report={report}
                  pending={
                    updateReportMutation.isPending
                    && updateReportMutation.variables?.report.userId === report.userId
                    && updateReportMutation.variables?.report.reviewId === report.reviewId
                  }
                  deletePending={deleteReviewMutation.isPending && deleteReviewMutation.variables === report.reviewId}
                  onStatusChange={(status) => updateReportMutation.mutate({ report, status })}
                  onDelete={() => {
                    if (window.confirm('Xóa đánh giá bị báo cáo này? Thao tác này không thể hoàn tác.')) {
                      deleteReviewMutation.mutate(report.reviewId);
                    }
                  }}
                />
              ))}
            </div>
            {reports.length > 0 && (
              <SidePanelPager
                page={reportPage}
                totalPages={reportTotalPages}
                total={reports.length}
                pageSize={sidePanelPageSize}
                onPageChange={setReportPage}
              />
            )}
          </Card>

          <Card className="shadow-none">
            <div className="flex items-center gap-2">
              <ClipboardList size={18} />
              <h2 className="text-lg font-black tracking-tight text-ink">Yêu cầu thêm mới</h2>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {(['PENDING', 'APPROVED', 'REJECTED'] as AddRequestStatus[]).map((status) => (
                <button
                  className={`rounded-full border px-3 py-2 text-xs font-black transition ${requestStatus === status ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-neutral-300'}`}
                  key={status}
                  type="button"
                  onClick={() => setRequestStatus(status)}
                >
                  {formatRequestStatus(status)} {requests.filter((request) => request.status === status).length}
                </button>
              ))}
            </div>
            {addRequestsQuery.isLoading && <p className="mt-5 text-sm font-semibold text-charcoal">Đang tải yêu cầu...</p>}
            {addRequestsQuery.isError && <p className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{getApiErrorMessage(addRequestsQuery.error)}</p>}
            {updateAddRequestMutation.isError && <p className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{getApiErrorMessage(updateAddRequestMutation.error)}</p>}
            <div className="mt-5 space-y-3">
              {!addRequestsQuery.isLoading && !addRequestsQuery.isError && filteredRequests.length === 0 && (
                <p className="rounded-2xl border border-line bg-white p-4 text-sm font-semibold text-muted">Không có yêu cầu ở trạng thái này.</p>
              )}
              {pagedRequests.map((request) => (
                <div key={request.id} className="rounded-2xl border border-line bg-white p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="rounded-full bg-[#e8efe8] px-3 py-1 text-xs font-black text-ink">{formatRequestType(request.type)}</span>
                    <span className="text-xs font-semibold text-muted">{request.requesterName || request.requesterContact || 'ẩn danh'}</span>
                  </div>
                  <h3 className="mt-3 text-sm font-black text-ink">{request.type === 'UNIVERSITY' ? request.universityName : request.lecturerName}</h3>
                  <p className="mt-1 text-sm leading-6 text-charcoal">{request.type === 'UNIVERSITY' ? request.address || 'Chưa cung cấp địa chỉ' : request.department}</p>
                  {request.type === 'LECTURER' && <p className="mt-1 text-xs font-semibold text-muted">{request.universityName || request.universityId}</p>}
                  {(request.description || request.note) && (
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-charcoal">{request.description || request.note}</p>
                  )}
                  <p className="mt-3 text-xs font-semibold text-muted">{new Date(request.createdAt).toLocaleString()}</p>
                  {request.status === 'PENDING' && (
                    <div className="mt-4 flex gap-2">
                      <Button
                        type="button"
                        className="h-9 px-3 py-0 text-xs"
                        disabled={updateAddRequestMutation.isPending}
                        onClick={() => updateAddRequestMutation.mutate({ request, status: 'APPROVED' })}
                      >
                        <Plus size={14} /> Duyệt
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-9 px-3 py-0 text-xs"
                        disabled={updateAddRequestMutation.isPending}
                        onClick={() => updateAddRequestMutation.mutate({ request, status: 'REJECTED' })}
                      >
                        Từ chối
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {filteredRequests.length > 0 && (
              <SidePanelPager
                page={requestPage}
                totalPages={requestTotalPages}
                total={filteredRequests.length}
                pageSize={sidePanelPageSize}
                onPageChange={setRequestPage}
              />
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-line bg-white px-3 py-4">
      <p className="text-2xl font-black text-ink">{value}</p>
      <p className="mt-1 text-xs font-bold text-muted">{label}</p>
    </div>
  );
}

function formatRequestStatus(status: AddRequestStatus) {
  return status === 'PENDING' ? 'Chờ duyệt' : status === 'APPROVED' ? 'Đã duyệt' : 'Từ chối';
}

function formatRequestType(type: AddRequest['type']) {
  return type === 'UNIVERSITY' ? 'Trường' : 'Giảng viên';
}

function ManagementPanel({ icon, title, description, children }: { icon: React.ReactNode; title: string; description: string; children: React.ReactNode }) {
  return (
    <Card className="shadow-none">
      <div className="mb-5 flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-line bg-white text-ink">{icon}</div>
        <div>
          <h2 className="text-xl font-black tracking-tight text-ink">{title}</h2>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
      </div>
      {children}
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-charcoal">{label}</span>
      {children}
    </label>
  );
}

function FormActions({ error, editing, pending, onCancel }: { error: string; editing: boolean; pending: boolean; onCancel: () => void }) {
  return (
    <div className="flex flex-col gap-3 lg:col-span-full">
      {error && <p className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} type="submit">{pending ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo'}</Button>
        {editing && <Button type="button" variant="ghost" onClick={onCancel}>Hủy</Button>}
      </div>
    </div>
  );
}

function SidePanelPager({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs font-semibold text-muted">
      <span>{start}-{end} / {total} / trang {page}/{totalPages}</span>
      <div className="flex gap-2">
        <Button type="button" variant="ghost" className="h-8 px-3 py-0 text-xs" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Trước
        </Button>
        <Button type="button" variant="ghost" className="h-8 px-3 py-0 text-xs" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          Sau
        </Button>
      </div>
    </div>
  );
}

function ModerationCard({
  review,
  pending,
  deletePending,
  onStatusChange,
  onDelete
}: {
  review: ModerationReview;
  pending: boolean;
  deletePending: boolean;
  onStatusChange: (status: ModerationReview['moderationStatus']) => void;
  onDelete: () => void;
}) {
  const statusLabel = review.moderationStatus === 'PENDING' ? 'Chờ duyệt' : review.moderationStatus === 'REJECTED' ? 'Từ chối' : 'Đã hiển thị';

  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-wide text-muted">Kiểm duyệt đánh giá</p>
          <h3 className="mt-1 text-sm font-black leading-6 text-ink">{review.lecturerName}</h3>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-black ${
          review.moderationStatus === 'REJECTED'
            ? 'border-red-200 bg-red-50 text-red-700'
            : review.moderationStatus === 'PENDING'
              ? 'border-amber-200 bg-amber-50 text-amber-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
        }`}>
          {statusLabel}
        </span>
      </div>
      <p className="mt-2 text-xs font-semibold leading-5 text-muted">
        {review.courseCode} / {review.semester} / {review.universityName}
      </p>
      <p className="mt-3 rounded-2xl border border-line bg-[#fbfbf8] p-3 text-sm font-semibold leading-6 text-charcoal">
        {review.moderationReason || 'Không có lý do kiểm duyệt'}
      </p>
      <p className="mt-2 text-xs font-semibold text-muted">Điểm {review.moderationScore.toFixed(3)} / {review.moderationModel ?? 'Không có model'}</p>
      <p className="mt-3 line-clamp-4 text-sm leading-6 text-charcoal">{review.content}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {review.moderationStatus !== 'PUBLISHED' && (
          <Button type="button" className="h-9 px-3 py-0 text-xs" disabled={pending} onClick={() => onStatusChange('PUBLISHED')}>
            Hiển thị
          </Button>
        )}
        {review.moderationStatus !== 'REJECTED' && (
          <Button type="button" variant="ghost" className="h-9 px-3 py-0 text-xs" disabled={pending} onClick={() => onStatusChange('REJECTED')}>
            Từ chối
          </Button>
        )}
        <Button type="button" variant="danger" className="h-9 px-3 py-0 text-xs" disabled={deletePending} onClick={onDelete}>
          <Trash2 size={14} /> Xóa
        </Button>
      </div>
    </div>
  );
}

function ReportCard({
  report,
  pending,
  deletePending,
  onStatusChange,
  onDelete
}: {
  report: ReviewReport;
  pending: boolean;
  deletePending: boolean;
  onStatusChange: (status: ReviewReport['status']) => void;
  onDelete: () => void;
}) {
  const reporterName = report.reporter.nickname ?? report.reporter.email ?? 'Người dùng ẩn danh';
  const statusLabel = report.status === 'PENDING' ? 'Chờ duyệt' : report.status === 'IN_REVIEW' ? 'Đang xem xét' : 'Đã xử lý';

  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-wide text-muted">Đánh giá bị báo cáo</p>
          <h3 className="mt-1 text-sm font-black leading-6 text-ink">{report.review.lecturerName}</h3>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-black ${
          report.status === 'RESOLVED'
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
            : report.status === 'IN_REVIEW'
              ? 'border-amber-200 bg-amber-50 text-amber-700'
              : 'border-red-200 bg-red-50 text-red-700'
        }`}>
          {statusLabel}
        </span>
      </div>
      <p className="mt-2 text-xs font-semibold leading-5 text-muted">
        {report.review.courseCode} / {report.review.semester} / {report.review.universityName}
      </p>
      <p className="mt-3 rounded-2xl border border-line bg-[#fbfbf8] p-3 text-sm font-semibold leading-6 text-charcoal">
        {report.reason}
      </p>
      <p className="mt-3 line-clamp-4 text-sm leading-6 text-charcoal">{report.review.content}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs font-semibold text-muted">
        <span>{reporterName}</span>
        <span>{new Date(report.createdAt).toLocaleString()}</span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {report.status === 'PENDING' && (
          <Button type="button" className="h-9 px-3 py-0 text-xs" disabled={pending} onClick={() => onStatusChange('IN_REVIEW')}>
            Nhận xử lý
          </Button>
        )}
        {report.status !== 'RESOLVED' && (
          <Button type="button" variant="ghost" className="h-9 px-3 py-0 text-xs" disabled={pending} onClick={() => onStatusChange('RESOLVED')}>
            Xử lý xong
          </Button>
        )}
        {report.status === 'RESOLVED' && (
          <Button type="button" variant="ghost" className="h-9 px-3 py-0 text-xs" disabled={pending} onClick={() => onStatusChange('PENDING')}>
            Mở lại
          </Button>
        )}
        <Button type="button" variant="danger" className="h-9 px-3 py-0 text-xs" disabled={deletePending} onClick={onDelete}>
          <Trash2 size={14} /> Xóa đánh giá
        </Button>
      </div>
    </div>
  );
}

function Directory({
  title,
  icon,
  query,
  onQueryChange,
  isLoading,
  error,
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  extraControl,
  children
}: {
  title: string;
  icon: React.ReactNode;
  query: string;
  onQueryChange: (value: string) => void;
  isLoading: boolean;
  error: string;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (value: number) => void;
  onPageSizeChange: (value: number) => void;
  extraControl?: React.ReactNode;
  children: React.ReactNode;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <Card className="shadow-none">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="text-lg font-black tracking-tight text-ink">{title}</h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
            <Input className="pl-9" value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Tìm kiếm" />
          </div>
          {extraControl}
        </div>
      </div>
      {isLoading && <p className="mt-5 text-sm font-semibold text-charcoal">Đang tải...</p>}
      {error && <p className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
      {!isLoading && !error && total === 0 && (
        <p className="mt-5 rounded-2xl border border-line bg-white p-4 text-sm font-semibold text-muted">Không tìm thấy bản ghi.</p>
      )}
      <div className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{children}</div>
      <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <span className="font-semibold">{start}-{end} / {total}</span>
        <div className="flex flex-wrap items-center gap-2">
          <Select className="w-24 py-2" value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))}>
            {pageSizeOptions.map((size) => <option key={size} value={size}>{size}</option>)}
          </Select>
          <Button type="button" variant="ghost" className="h-9 px-3 py-0" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            Trước
          </Button>
          <span className="px-2 font-bold text-ink">{page}/{totalPages}</span>
          <Button type="button" variant="ghost" className="h-9 px-3 py-0" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
            Sau
          </Button>
        </div>
      </div>
    </Card>
  );
}

function RecordCard({
  title,
  subtitle,
  description,
  columns,
  onOpen,
  onEdit,
  onDelete,
  deletePending
}: {
  title: string;
  subtitle: string;
  description?: string;
  columns: [string, string, string];
  onOpen?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  deletePending: boolean;
}) {
  return (
    <div className="p-4">
      <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr_1fr_auto] xl:items-start">
        <div className="min-w-0">
          <p className="mb-1 text-[11px] font-black uppercase tracking-wide text-muted">{columns[0]}</p>
          {onOpen ? (
            <button
              type="button"
              className="break-words text-left text-sm font-black leading-6 text-ink underline-offset-4 transition hover:underline"
              onClick={onOpen}
            >
              {title}
            </button>
          ) : (
            <h3 className="break-words text-sm font-black leading-6 text-ink">{title}</h3>
          )}
        </div>
        <div className="min-w-0">
          <p className="mb-1 text-[11px] font-black uppercase tracking-wide text-muted">{columns[1]}</p>
          <p className="break-words text-sm font-semibold leading-6 text-charcoal">{subtitle || 'Chưa có chi tiết'}</p>
        </div>
        <div className="min-w-0">
          <p className="mb-1 text-[11px] font-black uppercase tracking-wide text-muted">{columns[2]}</p>
          <p className="break-words text-sm leading-6 text-charcoal">{description || 'Chưa có chi tiết'}</p>
        </div>
        <div className="flex flex-wrap gap-2 xl:justify-end">
          <Button type="button" variant="ghost" className="h-9 px-3 py-0" onClick={onEdit} aria-label={`Sửa ${title}`}>
            <Pencil size={15} />
            Sửa
          </Button>
          <Button type="button" variant="danger" className="h-9 px-3 py-0" disabled={deletePending} onClick={onDelete} aria-label={`Xóa ${title}`}>
            <Trash2 size={15} />
            Xóa
          </Button>
        </div>
      </div>
    </div>
  );
}
