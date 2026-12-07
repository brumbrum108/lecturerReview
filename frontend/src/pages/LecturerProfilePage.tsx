import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bookmark, Building2, GraduationCap, Scale, Star, ThumbsUp, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ReviewCard } from '../components/reviews/ReviewCard';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Select, Textarea } from '../components/ui/Input';
import { useAuthUser } from '../hooks/useAuthUser';
import { api, getApiErrorMessage } from '../services/api';
import { Review, ReviewInteractionSummary, ReviewListResponse, ReviewSortOption } from '../types';

export function LecturerProfilePage() {
  const { id } = useParams();
  const user = useAuthUser();
  const location = useLocation();
  const navigate = useNavigate();
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [loginPromptText, setLoginPromptText] = useState('Đăng nhập để lưu giảng viên này vào bảng cá nhân.');
  const [reportTarget, setReportTarget] = useState<Review | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportError, setReportError] = useState('');
  const [editTarget, setEditTarget] = useState<Review | null>(null);
  const [editContent, setEditContent] = useState('');
  const [editError, setEditError] = useState('');
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewRatingFilter, setReviewRatingFilter] = useState('');
  const [reviewSort, setReviewSort] = useState<ReviewSortOption>('newest');
  const reviewLimit = 5;
  const queryClient = useQueryClient();
  const lecturerQuery = useQuery({
    queryKey: ['lecturer', id],
    queryFn: () => api.getLecturer(id ?? ''),
    enabled: Boolean(id),
  });
  const savedQuery = useQuery({
    queryKey: ['saved-lecturer', id, user?.id],
    queryFn: () => api.getSavedLecturerStatus(id ?? ''),
    enabled: Boolean(id && user),
  });
  const reviewsQuery = useQuery({
    queryKey: ['lecturer-reviews', id, reviewPage, reviewRatingFilter, reviewSort],
    queryFn: () => api.getLecturerReviews(id ?? '', reviewPage, reviewLimit, reviewRatingFilter, reviewSort),
    enabled: Boolean(id),
  });
  const reviewInteractionMutation = useMutation({
    mutationFn: async ({ reviewId, action, value, saved, reason }: { reviewId: string; action: 'vote' | 'save' | 'report'; value?: 1 | -1; saved?: boolean; reason?: string }) => {
      if (action === 'vote') return api.voteReview(reviewId, value ?? 1);
      if (action === 'save') return saved ? api.unsaveReview(reviewId) : api.saveReview(reviewId);
      return api.reportReview(reviewId, reason ?? '');
    },
    onSuccess: (updatedReview: ReviewInteractionSummary) => {
      queryClient.setQueriesData<ReviewListResponse>({ queryKey: ['lecturer-reviews', id] }, (current) => {
        if (!current) return current;

        return {
          ...current,
          items: current.items.map((review) => (
            review.id === updatedReview.id
              ? {
                  ...review,
                  likes: updatedReview.likes,
                  dislikes: updatedReview.dislikes,
                  saved: updatedReview.saved,
                  userVote: updatedReview.userVote,
                  reported: updatedReview.reported,
                }
              : review
          )),
        };
      });
      setReportTarget(null);
      setReportReason('');
      setReportError('');
      queryClient.invalidateQueries({ queryKey: ['lecturer-reviews', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => setReportError(getApiErrorMessage(err)),
  });
  const deleteReviewMutation = useMutation({
    mutationFn: (reviewId: string) => api.deleteReview(reviewId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lecturer-reviews', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['admin-review-reports'] });
    },
  });
  const editReviewMutation = useMutation({
    mutationFn: ({ reviewId, content }: { reviewId: string; content: string }) => api.updateAnonymousReview(reviewId, content),
    onSuccess: () => {
      setEditTarget(null);
      setEditContent('');
      setEditError('');
      queryClient.invalidateQueries({ queryKey: ['lecturer-reviews', id] });
    },
    onError: (err) => setEditError(getApiErrorMessage(err)),
  });
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!id) return false;
      return savedQuery.data ? api.unsaveLecturer(id) : api.saveLecturer(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-lecturer', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  if (lecturerQuery.isLoading) {
    return <p className="text-charcoal">Đang tải giảng viên...</p>;
  }

  if (lecturerQuery.isError || !lecturerQuery.data) {
    return (
      <Card className="shadow-none">
        <p className="text-sm font-semibold text-red-700">
          {lecturerQuery.isError ? getApiErrorMessage(lecturerQuery.error) : 'Không tìm thấy giảng viên.'}
        </p>
      </Card>
    );
  }

  const lecturer = lecturerQuery.data;
  const reviewData = reviewsQuery.data;
  const stats = reviewData?.stats;
  const reviewTotal = reviewData?.total ?? 0;
  const reviewTotalPages = Math.max(1, Math.ceil(reviewTotal / reviewLimit));
  const initials = lecturer.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSave = () => {
    if (!user) {
      setLoginPromptText('Đăng nhập để lưu giảng viên này vào bảng cá nhân.');
      setShowLoginPrompt(true);
      return;
    }

    saveMutation.mutate();
  };

  const requireLogin = (message: string) => {
    setLoginPromptText(message);
    setShowLoginPrompt(true);
  };

  const submitReport = () => {
    if (!reportTarget) return;
    const reason = reportReason.trim();
    if (reason.length < 10) {
      setReportError('Vui lòng mô tả vấn đề ít nhất 10 ký tự.');
      return;
    }

    reviewInteractionMutation.mutate({ reviewId: reportTarget.id, action: 'report', reason });
  };

  const submitEdit = () => {
    if (!editTarget) return;
    const content = editContent.trim();
    if (content.length < 10) {
      setEditError('Vui lòng viết ít nhất 10 ký tự.');
      return;
    }

    editReviewMutation.mutate({ reviewId: editTarget.id, content });
  };

  return (
    <div className="space-y-6">
      <Link to="/search" className="inline-flex">
        <Button type="button" variant="ghost">
          <ArrowLeft size={16} />
          Quay lại tìm kiếm
        </Button>
      </Link>

      <section className="rounded-[28px] border border-line bg-[#fbfbf8] p-6 shadow-soft">
        <div className="flex flex-col gap-5 md:flex-row md:items-start">
          <div className="grid h-20 w-20 shrink-0 place-items-center rounded-[24px] border border-line bg-white text-2xl font-black text-ink">
            {initials || <UserRound size={24} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="editorial-eyebrow">Giảng viên</p>
            <h1 className="page-title mt-3 break-words">{lecturer.name}</h1>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <InfoRow icon={<GraduationCap size={18} />} label="Khoa/bộ môn" value={lecturer.department} />
              <InfoRow icon={<Building2 size={18} />} label="Trường" value={lecturer.universityName} />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <StatCard icon={<Star size={18} />} label="Điểm trung bình" value={stats?.averageRating == null ? 'Chưa có điểm' : `${stats.averageRating}/5`} />
              <StatCard icon={<ThumbsUp size={18} />} label="Muốn học lại" value={stats?.wouldTakeAgainPercent == null ? 'Chưa có dữ liệu' : `${stats.wouldTakeAgainPercent}%`} />
              <StatCard icon={<Bookmark size={18} />} label="Đánh giá" value={String(stats?.reviewCount ?? 0)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 md:justify-end">
            <Link to={`/compare?professorA=${lecturer.id}`} className="inline-flex">
              <Button type="button">
                <Scale size={16} />
                So sánh
              </Button>
            </Link>
            <Button type="button" variant={savedQuery.data ? 'primary' : 'ghost'} onClick={handleSave} disabled={saveMutation.isPending}>
              <Bookmark fill={savedQuery.data ? 'currentColor' : 'none'} size={16} />
              {saveMutation.isPending ? 'Đang lưu...' : savedQuery.data ? 'Đã lưu' : 'Lưu'}
            </Button>
          </div>
        </div>
      </section>

      {showLoginPrompt && !user && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/35 px-4 backdrop-blur-sm">
          <Card className="relative w-full max-w-md shadow-lift">
            <button
              type="button"
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-neutral-300 hover:bg-[#f2f2ef]"
              onClick={() => setShowLoginPrompt(false)}
              aria-label="Đóng thông báo đăng nhập"
            >
              <X size={16} />
            </button>
            <div className="pr-10">
              <h2 className="text-2xl font-black tracking-tight text-ink">Cần đăng nhập</h2>
              <p className="mt-3 text-sm leading-6 text-charcoal">{loginPromptText}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Button type="button" onClick={() => navigate('/auth', { state: { from: location.pathname } })}>
                  Đăng nhập
                </Button>
                <Button type="button" variant="ghost" onClick={() => setShowLoginPrompt(false)}>
                  Để sau
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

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
              <Button type="button" variant="danger" onClick={submitReport} disabled={reviewInteractionMutation.isPending}>
                {reviewInteractionMutation.isPending ? 'Đang gửi...' : 'Gửi báo cáo'}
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
              <p className="mt-3 text-sm leading-6 text-charcoal">Đánh giá ẩn danh có thể được sửa từ cùng trình duyệt trong 48 giờ.</p>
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
              <Button type="button" onClick={submitEdit} disabled={editReviewMutation.isPending}>
                {editReviewMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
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

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="editorial-eyebrow">Phản hồi sinh viên</p>
            <h2 className="mt-2 text-xl font-black tracking-tight text-ink">Đánh giá</h2>
          </div>
          <Link to={`/review?professor=${lecturer.id}`} className="inline-flex">
            <Button type="button">Viết đánh giá</Button>
          </Link>
        </div>
        <div className="grid gap-3 rounded-[28px] border border-line bg-white p-4 shadow-soft sm:grid-cols-2">
          <Select
            value={reviewRatingFilter}
            onChange={(event) => {
              setReviewRatingFilter(event.target.value);
              setReviewPage(1);
            }}
          >
            <option value="">Tất cả số sao</option>
            <option value="5">5 sao</option>
            <option value="4">4 sao</option>
            <option value="3">3 sao</option>
            <option value="2">2 sao</option>
            <option value="1">1 sao</option>
          </Select>
          <Select
            value={reviewSort}
            onChange={(event) => {
              setReviewSort(event.target.value as ReviewSortOption);
              setReviewPage(1);
            }}
          >
            <option value="newest">Mới nhất</option>
            <option value="highest">Điểm cao nhất</option>
            <option value="lowest">Điểm thấp nhất</option>
            <option value="liked">Nhiều lượt thích</option>
          </Select>
        </div>
        {reviewsQuery.isLoading && (
          <Card className="shadow-none">
            <p className="text-sm font-semibold text-muted">Đang tải đánh giá...</p>
          </Card>
        )}
        {reviewsQuery.isError && (
          <Card className="shadow-none">
            <p className="text-sm font-semibold text-red-700">{getApiErrorMessage(reviewsQuery.error)}</p>
          </Card>
        )}
        {!reviewsQuery.isLoading && !reviewsQuery.isError && reviewData?.items.length === 0 && (
          <Card className="shadow-none">
            <p className="text-sm font-semibold text-muted">Giảng viên này chưa có đánh giá.</p>
          </Card>
        )}
        {reviewData?.items.map((review) => (
          <ReviewCard
            review={review}
            key={review.id}
            hideReport={user?.role === 'ADMIN'}
            busyAction={
              deleteReviewMutation.isPending && deleteReviewMutation.variables === review.id
                ? `delete-${review.id}`
                : reviewInteractionMutation.isPending && reviewInteractionMutation.variables
                  ? `${reviewInteractionMutation.variables.action}-${reviewInteractionMutation.variables.reviewId}`
                  : undefined
            }
            onVote={(item, value) => {
              if (!user) {
                requireLogin('Đăng nhập để thích hoặc không thích đánh giá.');
                return;
              }
              reviewInteractionMutation.mutate({ reviewId: item.id, action: 'vote', value });
            }}
            onSave={(item) => {
              if (!user) {
                requireLogin('Đăng nhập để lưu đánh giá vào bảng cá nhân.');
                return;
              }
              reviewInteractionMutation.mutate({ reviewId: item.id, action: 'save', saved: item.saved });
            }}
            onReport={(item) => {
              if (!user) {
                requireLogin('Đăng nhập để báo cáo đánh giá.');
                return;
              }
              setReportTarget(item);
              setReportReason('');
              setReportError('');
            }}
            onEdit={(item) => {
              setEditTarget(item);
              setEditContent(item.content);
              setEditError('');
            }}
            onDelete={user?.role === 'ADMIN'
              ? (item) => {
                  if (window.confirm('Xóa đánh giá này? Thao tác này không thể hoàn tác.')) {
                    deleteReviewMutation.mutate(item.id);
                  }
                }
              : undefined}
          />
        ))}
        {reviewTotal > reviewLimit && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] border border-line bg-white p-4 text-sm font-semibold text-muted">
            <span>{`${(reviewPage - 1) * reviewLimit + 1}-${Math.min(reviewTotal, reviewPage * reviewLimit)}`} / {reviewTotal}</span>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" disabled={reviewPage <= 1} onClick={() => setReviewPage(reviewPage - 1)}>Trước</Button>
              <span className="px-2 font-black text-ink">{reviewPage}/{reviewTotalPages}</span>
              <Button type="button" variant="ghost" disabled={reviewPage >= reviewTotalPages} onClick={() => setReviewPage(reviewPage + 1)}>Sau</Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-center gap-2 text-ink">
        {icon}
        <span className="text-xs font-black uppercase tracking-wide text-muted">{label}</span>
      </div>
      <p className="mt-2 text-xl font-black text-ink">{value}</p>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 text-ink">{icon}</div>
        <div>
          <p className="text-xs font-black uppercase tracking-wide text-muted">{label}</p>
          <p className="mt-1 break-words text-sm font-bold leading-6 text-charcoal">{value}</p>
        </div>
      </div>
    </div>
  );
}
