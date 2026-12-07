import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, FileText, Star, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Textarea } from '../components/ui/Input';
import { LecturerCard } from '../components/professors/LecturerCard';
import { ReviewCard } from '../components/reviews/ReviewCard';
import { useAuthUser } from '../hooks/useAuthUser';
import { api, getApiErrorMessage } from '../services/api';
import { Review } from '../types';

export function DashboardPage() {
  const user = useAuthUser();
  const queryClient = useQueryClient();
  const [reportTarget, setReportTarget] = useState<Review | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportError, setReportError] = useState('');
  const [editTarget, setEditTarget] = useState<Review | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editError, setEditError] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['dashboard', user?.id], queryFn: api.getDashboard });
  const savedReviewMutation = useMutation({
    mutationFn: (reviewId: string) => api.unsaveReview(reviewId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
  const reportMutation = useMutation({
    mutationFn: ({ reviewId, reason }: { reviewId: string; reason: string }) => api.reportReview(reviewId, reason),
    onSuccess: () => {
      setReportTarget(null);
      setReportReason('');
      setReportError('');
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => setReportError(getApiErrorMessage(err)),
  });
  const editMutation = useMutation({
    mutationFn: ({ reviewId, content }: { reviewId: string; content: string }) => api.updateMyReview(reviewId, content),
    onSuccess: () => {
      setEditTarget(null);
      setEditContent('');
      setEditError('');
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => setEditError(getApiErrorMessage(err)),
  });
  const deleteMutation = useMutation({
    mutationFn: (reviewId: string) => api.deleteReview(reviewId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['lecturer-reviews'] });
    },
  });

  if (isLoading || !data || !user) {
    return <p className="text-charcoal">Đang tải tài khoản...</p>;
  }

  const displayName = user.nickname ?? user.email ?? 'Tài khoản';
  const isAdmin = user.role === 'ADMIN';
  const submitReport = () => {
    if (!reportTarget) return;
    const reason = reportReason.trim();
    if (reason.length < 10) {
      setReportError('Vui lòng mô tả vấn đề ít nhất 10 ký tự.');
      return;
    }

    reportMutation.mutate({ reviewId: reportTarget.id, reason });
  };
  const submitEdit = () => {
    if (!editTarget) return;
    const content = editContent.trim();
    if (content.length < 10) {
      setEditError('Vui lòng viết ít nhất 10 ký tự.');
      return;
    }

    editMutation.mutate({ reviewId: editTarget.id, content });
  };

  return (
    <div className="space-y-6">
      {reportTarget && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/35 px-4 backdrop-blur-sm">
          <Card className="relative w-full max-w-lg shadow-lift">
            <button
              type="button"
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-neutral-300 hover:bg-[#f2f2ef]"
              onClick={() => {
                setReportTarget(null);
                setReportReason('');
                setReportError('');
              }}
              aria-label="Đóng hộp thoại báo cáo"
            >
              <X size={16} />
            </button>
            <div className="pr-10">
              <h2 className="text-2xl font-black tracking-tight text-ink">Báo cáo đánh giá</h2>
              <p className="mt-3 text-sm leading-6 text-charcoal">Cho quản trị viên biết đánh giá này có vấn đề gì.</p>
            </div>
            <Textarea
              className="mt-5 min-h-36"
              value={reportReason}
              maxLength={1000}
              onChange={(event) => {
                setReportReason(event.target.value);
                setReportError('');
              }}
              placeholder="Ví dụ: đánh giá này có quấy rối, spam hoặc thông tin riêng tư."
            />
            <div className="mt-2 flex items-center justify-between gap-3 text-xs font-semibold text-muted">
              <span>{reportReason.trim().length}/1000</span>
              <span>Tối thiểu 10 ký tự</span>
            </div>
            {reportError && <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{reportError}</p>}
            <div className="mt-6 flex flex-wrap gap-2">
              <Button type="button" variant="danger" onClick={submitReport} disabled={reportMutation.isPending}>
                {reportMutation.isPending ? 'Đang gửi...' : 'Gửi báo cáo'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setReportTarget(null);
                  setReportReason('');
                  setReportError('');
                }}
              >
                Hủy
              </Button>
            </div>
          </Card>
        </div>
      )}

      {editTarget && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/35 px-4 backdrop-blur-sm">
          <Card className="relative w-full max-w-lg shadow-lift">
            <button
              type="button"
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-neutral-300 hover:bg-[#f2f2ef]"
              onClick={() => {
                setEditTarget(null);
                setEditContent('');
                setEditError('');
              }}
              aria-label="Đóng hộp thoại chỉnh sửa"
            >
              <X size={16} />
            </button>
            <div className="pr-10">
              <h2 className="text-2xl font-black tracking-tight text-ink">Sửa đánh giá</h2>
              <p className="mt-3 text-sm leading-6 text-charcoal">Đánh giá gửi khi đã đăng nhập có thể chỉnh sửa bất kỳ lúc nào.</p>
            </div>
            <Textarea
              className="mt-5 min-h-44"
              value={editContent}
              maxLength={10000}
              onChange={(event) => {
                setEditContent(event.target.value);
                setEditError('');
              }}
            />
            <div className="mt-2 flex items-center justify-between gap-3 text-xs font-semibold text-muted">
              <span>{editContent.trim().length}/10000</span>
              <span>Tối thiểu 10 ký tự</span>
            </div>
            {editError && <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">{editError}</p>}
            <div className="mt-6 flex flex-wrap gap-2">
              <Button type="button" onClick={submitEdit} disabled={editMutation.isPending}>
                {editMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setEditTarget(null);
                  setEditContent('');
                  setEditError('');
                }}
              >
                Hủy
              </Button>
            </div>
          </Card>
        </div>
      )}

      <section className="rounded-[28px] border border-line bg-[#fbfbf8] p-6 shadow-soft">
        <div>
          <p className="editorial-eyebrow">Tài khoản</p>
          <h1 className="page-title mt-3">{isAdmin ? 'Bảng quản trị' : 'Bảng cá nhân sinh viên'}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl border border-line bg-white text-ink">
              <UserRound size={20} />
            </div>
            <div>
              <p className="text-lg font-black text-ink">{displayName}</p>
              <p className="text-sm font-semibold text-muted">{user.role === 'ADMIN' ? 'Tài khoản admin' : 'Tài khoản sinh viên'}</p>
            </div>
            {isAdmin && (
              <Link to="/admin" className="inline-flex">
                <Button type="button" variant="ghost">Khu quản trị</Button>
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <AccountStat icon={<Bookmark size={18} />} label="Giảng viên đã lưu" value={data.savedProfessors.length} />
        <AccountStat icon={<Star size={18} />} label="Đánh giá đã lưu" value={data.savedReviews.length} />
        <AccountStat icon={<FileText size={18} />} label="Đánh giá của tôi" value={data.myReviews.length} />
      </section>

      <section>
        <div className="space-y-6">
          <DashboardSection title="Giảng viên đã lưu" emptyText="Bạn chưa lưu giảng viên nào." count={data.savedProfessors.length}>
            <div className="grid gap-4 lg:grid-cols-2">
              {data.savedProfessors.map((lecturer) => (
                <LecturerCard lecturer={lecturer} key={lecturer.id} />
              ))}
            </div>
          </DashboardSection>

          <DashboardSection title="Đánh giá đã lưu" emptyText="Bạn chưa lưu đánh giá nào." count={data.savedReviews.length}>
            <div className="space-y-4">
              {data.savedReviews.map((review) => (
                <ReviewCard
                  review={review}
                  key={review.id}
                  hideReport={isAdmin}
                  busyAction={
                    savedReviewMutation.isPending && savedReviewMutation.variables === review.id
                      ? `save-${review.id}`
                      : reportMutation.isPending && reportMutation.variables?.reviewId === review.id
                        ? `report-${review.id}`
                        : undefined
                  }
                  onSave={(item) => savedReviewMutation.mutate(item.id)}
                  onReport={(item) => {
                    setReportTarget(item);
                    setReportReason('');
                    setReportError('');
                  }}
                />
              ))}
            </div>
          </DashboardSection>

          <DashboardSection title="Đánh giá tôi đã gửi" emptyText="Bạn chưa gửi đánh giá nào." count={data.myReviews.length}>
            <div className="space-y-4">
              {data.myReviews.map((review) => (
                <ReviewCard
                  review={review}
                  key={review.id}
                  hideSaveReport
                  busyAction={
                    editMutation.isPending && editMutation.variables?.reviewId === review.id
                      ? `edit-${review.id}`
                      : deleteMutation.isPending && deleteMutation.variables === review.id
                        ? `delete-${review.id}`
                        : undefined
                  }
                  onEdit={(item) => {
                    setEditTarget(item);
                    setEditContent(item.content);
                    setEditError('');
                  }}
                  onDelete={(item) => {
                    if (window.confirm('Xóa đánh giá này? Hành động này không thể hoàn tác.')) {
                      deleteMutation.mutate(item.id);
                    }
                  }}
                />
              ))}
            </div>
          </DashboardSection>
        </div>
      </section>
    </div>
  );
}

function AccountStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <Card className="shadow-none">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-2xl border border-line bg-white text-ink">{icon}</div>
        <div>
          <p className="text-2xl font-black text-ink">{value}</p>
          <p className="text-xs font-bold text-muted">{label}</p>
        </div>
      </div>
    </Card>
  );
}

function DashboardSection({ title, emptyText, count, children }: { title: string; emptyText: string; count?: number; children: React.ReactNode }) {
  const childCount = count ?? 1;

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="section-title">{title}</h2>
        {typeof count === 'number' && <Badge>{count}</Badge>}
      </div>
      {childCount === 0 ? (
        <Card className="shadow-none">
          <p className="text-sm font-semibold text-muted">{emptyText}</p>
        </Card>
      ) : children}
    </section>
  );
}
