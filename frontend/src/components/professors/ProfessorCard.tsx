import { Bookmark, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Professor } from '../../types';
import { departmentName, universityName } from '../../utils/lookups';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

export function ProfessorCard({ professor }: { professor: Professor }) {
  return (
    <Card className="group transition duration-200 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-lift">
      <div className="flex items-start justify-between gap-4">
        <Link to={`/professors/${professor.id}`} className="flex min-w-0 gap-4">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-line bg-[#f1f1ee] text-sm font-black text-ink">
            {professor.avatarSeed}
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-black tracking-tight text-ink transition group-hover:text-charcoal">
              {professor.name}
            </h3>
            <p className="mt-1 text-sm font-medium text-muted">{universityName(professor.universityId)}</p>
            <p className="text-sm text-neutral-500">{departmentName(professor.departmentId)}</p>
          </div>
        </Link>
        <button className="rounded-full border border-line bg-white p-2 text-muted transition hover:border-ink hover:text-ink">
          <Bookmark fill={professor.saved ? 'currentColor' : 'none'} size={18} />
        </button>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
        <Metric label="Đánh giá" value={professor.rating.toFixed(1)} icon />
        <Metric label="Độ khó" value={professor.difficulty.toFixed(1)} />
        <Metric label="Lượt đánh giá" value={String(professor.reviewCount)} />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {professor.tags.map((tag) => (
          <Badge key={tag}>{tag}</Badge>
        ))}
      </div>
    </Card>
  );
}

function Metric({ label, value, icon }: { label: string; value: string; icon?: boolean }) {
  return (
    <div className="rounded-2xl border border-line bg-[#fafafa] p-3">
      <div className="flex items-center justify-center gap-1 text-xl font-black text-ink">
        {icon && <Star className="fill-ink text-ink" size={15} />}
        {value}
      </div>
      <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</div>
    </div>
  );
}
