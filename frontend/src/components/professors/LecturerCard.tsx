import { Building2, GraduationCap, MessageSquare, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Lecturer } from '../../types';
import { Card } from '../ui/Card';

export function LecturerCard({ lecturer }: { lecturer: Lecturer }) {
  const initials = lecturer.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Card className="transition duration-200 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-lift">
      <Link to={`/lecturers/${lecturer.id}`} className="block">
      <div className="flex gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-line bg-[#f1f1ee] text-sm font-black text-ink">
          {initials}
        </div>
        <div className="min-w-0">
          <h3 className="break-words text-lg font-black tracking-tight text-ink">{lecturer.name}</h3>
          <p className="mt-2 flex items-start gap-2 text-sm font-semibold leading-6 text-muted">
            <GraduationCap className="mt-1 shrink-0" size={16} />
            {lecturer.department}
          </p>
          <p className="mt-1 flex items-start gap-2 text-sm leading-6 text-charcoal">
            <Building2 className="mt-1 shrink-0" size={16} />
            {lecturer.universityName}
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-black text-ink">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-[#f5f5f2] px-3 py-1.5">
              <Star fill="currentColor" size={14} />
              {lecturer.averageRating == null ? 'Chưa có điểm' : `${lecturer.averageRating}/5`}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5">
              <MessageSquare size={14} />
              {lecturer.reviewCount ?? 0} đánh giá
            </span>
          </div>
        </div>
      </div>
      </Link>
    </Card>
  );
}
