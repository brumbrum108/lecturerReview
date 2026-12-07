import { Bookmark, Flag, Pencil, ThumbsDown, ThumbsUp, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Review } from '../../types';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { cn } from '../../utils/cn';

const attendanceLabels: Record<string, string> = {
  Mandatory: 'Bắt buộc',
  Optional: 'Không bắt buộc hoàn toàn',
  'Not required': 'Không cần',
};

const textbookLabels: Record<string, string> = {
  Required: 'Bắt buộc',
  Recommended: 'Nên có',
  'Not used': 'Không dùng',
};

const tagLabels: Record<string, string> = {
  'Lots of projects': 'Nhiều đồ án',
  'Tough exams': 'Đề thi khó',
  Inspirational: 'Truyền cảm hứng',
  'Clear grading': 'Chấm điểm rõ ràng',
  Accessible: 'Dễ trao đổi',
  'Lecture heavy': 'Nặng về bài giảng',
  'Fast feedback': 'Phản hồi nhanh',
  'Research focused': 'Thiên về nghiên cứu',
};

function formatSemester(semester: string) {
  return semester
    .replace('Spring', 'Học kỳ xuân')
    .replace('Summer', 'Học kỳ hè')
    .replace('Fall', 'Học kỳ thu')
    .replace('Winter', 'Học kỳ đông');
}

export function ReviewCard({
  review,
  fixedHeight = false,
  hideSaveReport = false,
  hideReport = false,
  onVote,
  onSave,
  onReport,
  onDelete,
  onEdit,
  busyAction,
}: {
  review: Review;
  fixedHeight?: boolean;
  hideSaveReport?: boolean;
  hideReport?: boolean;
  onVote?: (review: Review, value: 1 | -1) => void;
  onSave?: (review: Review) => void;
  onReport?: (review: Review) => void;
  onDelete?: (review: Review) => void;
  onEdit?: (review: Review) => void;
  busyAction?: string;
}) {
  return (
    <Card
      className={cn(
        'flex flex-col transition duration-200 hover:border-neutral-300',
        fixedHeight && 'h-full min-h-[430px]',
      )}
    >
      <ReviewCardContent review={review} hideSaveReport={hideSaveReport} hideReport={hideReport} onVote={onVote} onSave={onSave} onReport={onReport} onDelete={onDelete} onEdit={onEdit} busyAction={busyAction} />
    </Card>
  );
}

function ReviewCardContent({
  review,
  hideSaveReport,
  hideReport,
  onVote,
  onSave,
  onReport,
  onDelete,
  onEdit,
  busyAction,
}: {
  review: Review;
  hideSaveReport: boolean;
  hideReport: boolean;
  onVote?: (review: Review, value: 1 | -1) => void;
  onSave?: (review: Review) => void;
  onReport?: (review: Review) => void;
  onDelete?: (review: Review) => void;
  onEdit?: (review: Review) => void;
  busyAction?: string;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="min-w-0">
          <p className="text-sm font-black uppercase tracking-[0.16em] text-ink">
            Sinh viên ẩn danh
          </p>
          {review.lecturerName && (
            <Link
              to={`/lecturers/${review.professorId}`}
              className="mt-2 block text-lg font-black tracking-tight text-ink underline-offset-4 transition hover:underline"
            >
              {review.lecturerName}
            </Link>
          )}
          {review.universityName && <p className="mt-1 text-sm font-semibold text-muted">{review.universityName}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-muted">
            <span className="rounded-xl border border-ink bg-ink px-3 py-1.5 text-sm font-black text-white">
              {review.courseCode}
            </span>
            <span className="text-neutral-300">|</span>
            <span>{formatSemester(review.semester)}</span>
            <span className="text-neutral-300">|</span>
            <span>Điểm danh: {attendanceLabels[review.attendance] ?? review.attendance}</span>
            <span className="text-neutral-300">|</span>
            <span>Giáo trình: {textbookLabels[review.textbook] ?? review.textbook}</span>
            {review.grade && (
              <>
                <span className="text-neutral-300">|</span>
                <span>Điểm: {review.grade}</span>
              </>
            )}
          </div>
        </div>
        <div className="rounded-2xl border border-ink bg-ink px-4 py-2 text-lg font-black text-white">
          {review.rating}/5
        </div>
      </div>

      <p className="mt-5 text-[15px] leading-8 text-charcoal">{review.content}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        {review.tags.map((tag) => (
          <Badge key={tag}>{tagLabels[tag] ?? tag}</Badge>
        ))}
      </div>

      <div className="mt-auto flex flex-wrap gap-2 pt-6 text-sm font-semibold text-muted">
        <ActionButton active={review.userVote === 1} disabled={busyAction === `vote-${review.id}`} onClick={() => onVote?.(review, 1)}>
          <ThumbsUp size={15} /> {review.likes}
        </ActionButton>
        <ActionButton active={review.userVote === -1} disabled={busyAction === `vote-${review.id}`} onClick={() => onVote?.(review, -1)}>
          <ThumbsDown size={15} /> {review.dislikes}
        </ActionButton>
        {!hideSaveReport && (
          <>
            <ActionButton active={Boolean(review.saved)} disabled={busyAction === `save-${review.id}`} onClick={() => onSave?.(review)}>
              <Bookmark fill={review.saved ? 'currentColor' : 'none'} size={15} /> {review.saved ? 'Đã lưu' : 'Lưu'}
            </ActionButton>
            {!hideReport && (
              <button
                type="button"
                disabled={busyAction === `report-${review.id}` || review.reported}
                onClick={() => onReport?.(review)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 transition disabled:cursor-not-allowed disabled:opacity-70 ${
                  review.reported
                    ? 'border-red-200 bg-red-100 text-red-800'
                    : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                }`}
              >
                <Flag size={15} /> {review.reported ? 'Đã báo cáo' : 'Báo cáo'}
              </button>
            )}
          </>
        )}
        {onDelete && (
          <button
            type="button"
            disabled={busyAction === `delete-${review.id}`}
            onClick={() => onDelete(review)}
            className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-2 text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <Trash2 size={15} /> Xóa
          </button>
        )}
        {review.canEdit && onEdit && (
          <button
            type="button"
            disabled={busyAction === `edit-${review.id}`}
            onClick={() => onEdit(review)}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-[#f5f5f2] px-3 py-2 text-ink transition hover:border-neutral-300 hover:bg-white disabled:cursor-not-allowed disabled:opacity-70"
          >
            <Pencil size={15} /> Sửa
          </button>
        )}
      </div>
    </div>
  );
}

function ActionButton({ children, active = false, disabled = false, onClick }: { children: React.ReactNode; active?: boolean; disabled?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 transition disabled:cursor-not-allowed disabled:opacity-70 ${
        active ? 'border-ink bg-ink text-white' : 'border-line bg-[#f5f5f2] hover:border-neutral-300 hover:bg-white hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}
