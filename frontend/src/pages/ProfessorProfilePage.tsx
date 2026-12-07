import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';
import { BarChart3, PenLine } from 'lucide-react';
import { useProfessor, useProfessorReviews } from '../hooks/useProfessors';
import { departmentName, universityName } from '../utils/lookups';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ReviewCard } from '../components/reviews/ReviewCard';
import { Select } from '../components/ui/Input';
import { SortOption } from '../types';

export function ProfessorProfilePage() {
  const { id = '' } = useParams();
  const [sort, setSort] = useState<SortOption>('newest');
  const { data: p } = useProfessor(id);
  const { data: reviews = [] } = useProfessorReviews(id, sort);

  if (!p) return <p className="text-charcoal">Không tìm thấy giảng viên.</p>;

  const dist = [5, 4, 3, 2, 1].map((score) => ({
    score,
    count: reviews.filter((review) => review.rating === score).length + score,
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-[330px_1fr]">
      <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
        <Card>
          <div className="grid h-20 w-20 place-items-center rounded-[24px] border border-line bg-[#f1f1ee] text-2xl font-black">
            {p.avatarSeed}
          </div>
          <h1 className="mt-5 text-3xl font-black tracking-tight text-ink">{p.name}</h1>
          <p className="mt-2 font-medium text-muted">{universityName(p.universityId)}</p>
          <p className="text-sm text-neutral-500">{departmentName(p.departmentId)}</p>
          <p className="mt-5 leading-7 text-charcoal">{p.bio}</p>
          <div className="mt-6 grid grid-cols-3 gap-2 text-center">
            <Metric label="Đánh giá" value={p.rating} />
            <Metric label="Độ khó" value={p.difficulty} />
            <Metric label="Học lại" value={`${p.wouldTakeAgain}%`} />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {p.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </div>
        </Card>
        <Link to={`/review?professor=${p.id}`}>
          <Button className="w-full">
            <PenLine size={17} /> Viết đánh giá
          </Button>
        </Link>
      </aside>

      <section className="space-y-5">
        <Card>
          <div className="flex items-center gap-2">
            <BarChart3 className="text-ink" />
            <h2 className="text-xl font-black tracking-tight">Phân bố điểm đánh giá</h2>
          </div>
          <div className="mt-6 space-y-3">
            {dist.map((item) => (
              <div className="flex items-center gap-3" key={item.score}>
                <span className="w-8 text-sm font-bold text-muted">{item.score}★</span>
                <div className="h-3 flex-1 rounded-full bg-[#eeeeea]">
                  <div
                    className="h-3 rounded-full bg-ink"
                    style={{ width: `${Math.min(100, item.count * 12)}%` }}
                  />
                </div>
                <span className="w-8 text-right text-sm font-semibold text-muted">{item.count}</span>
              </div>
            ))}
          </div>
        </Card>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="section-title">Đánh giá ẩn danh</h2>
          <Select className="max-w-52" value={sort} onChange={(event) => setSort(event.target.value as SortOption)}>
            <option value="newest">Mới nhất</option>
            <option value="highest">Điểm cao nhất</option>
            <option value="lowest">Điểm thấp nhất</option>
            <option value="liked">Nhiều lượt thích nhất</option>
          </Select>
        </div>
        {reviews.map((review) => (
          <ReviewCard review={review} key={review.id} />
        ))}
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border border-line bg-[#fafafa] p-3">
      <div className="font-black text-ink">{value}</div>
      <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</div>
    </div>
  );
}
