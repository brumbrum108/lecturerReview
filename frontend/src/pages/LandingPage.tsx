import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { EyeOff, Flag, MessageSquare, Search, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { LecturerCard } from '../components/professors/LecturerCard';
import { RotatingReviewPair } from '../components/reviews/RotatingReviewPair';
import { FloatingCharacter } from '../components/hero/FloatingCharacter';
import { SkeletonCard } from '../components/ui/State';
import { api } from '../services/api';
import { Lecturer } from '../types';

const featureItems = [
  { icon: Search, title: 'Tìm kiếm', text: 'Tìm giảng viên theo tên, trường hoặc khoa/bộ môn.' },
  { icon: MessageSquare, title: 'Đọc đánh giá', text: 'Xem điểm số, độ khó, thẻ mô tả và bối cảnh sinh viên.' },
  { icon: EyeOff, title: 'Đánh giá', text: 'Gửi phản hồi ẩn danh mà không cần đăng nhập.' },
  { icon: ShieldCheck, title: 'Bảo vệ', text: 'Báo cáo nội dung xấu và giữ chuẩn cộng đồng rõ ràng.' },
];

export function LandingPage() {
  const [featuredLecturers, setFeaturedLecturers] = useState<Lecturer[]>([]);
  const lecturersQuery = useQuery({
    queryKey: ['landing-lecturers'],
    queryFn: () => api.getLecturers('', 1, 30),
  });
  const reviewsQuery = useQuery({
    queryKey: ['landing-recent-reviews'],
    queryFn: () => api.getRecentReviews(8),
  });
  const lecturers = lecturersQuery.data?.items ?? [];
  // Cứ 5 giây đổi seed để random lại nhóm professor đang nổi bật.
  useEffect(() => {
    setFeaturedLecturers(pickFeaturedLecturers(lecturers));
  }, [lecturers]);

  useEffect(() => {
    if (lecturers.length <= 3) return undefined;

    const id = window.setInterval(() => {
      setFeaturedLecturers((currentLecturers) =>
        pickFeaturedLecturers(
          lecturers,
          currentLecturers.map((lecturer) => lecturer.id),
        ),
      );
    }, 5000);

    return () => window.clearInterval(id);
  }, [lecturers.length]);
  const reviews = reviewsQuery.data ?? [];

  return (
    <div className="space-y-24">
      <section className="grid min-h-[76vh] items-center gap-10 py-8 lg:grid-cols-[1fr_.96fr] lg:gap-16 lg:py-14">
        <div>
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-charcoal shadow-soft">
            <Sparkles size={16} />
            Giúp sinh viên chọn lựa phù hợp
          </div>
          <h1 className="max-w-4xl text-6xl font-black leading-[0.95] tracking-tight text-ink md:text-8xl">
            Biết người biết ta, trăm kỳ trăm 10
          </h1>
          <p className="mt-7 max-w-2xl text-lg leading-8 text-charcoal md:text-xl">
            Tìm kiếm giảng viên, đọc các bài đánh giá ẩn danh của sinh viên, so sánh mức độ khó của học phần và chia sẻ những phản hồi trung thực mà không tiết lộ danh tính của bạn.
          </p>

          <HeroRatingStars />
        </div>

        <div className="relative min-h-[540px] overflow-hidden lg:translate-x-6 xl:translate-x-10">
          <div className="pointer-events-none absolute inset-0 rounded-[40px] bg-[radial-gradient(circle_at_50%_22%,rgba(255,255,255,.78),transparent_36%),radial-gradient(circle_at_50%_84%,rgba(17,17,17,.08),transparent_34%)]" />
          <div className="relative z-10 grid min-h-[540px] place-items-center py-8">
            <FloatingCharacter
              src="/shush.webm"
              className="max-w-[420px] sm:max-w-[500px] lg:max-w-[560px]"
              depth={1.15}
              delay={0}
              scale={1}
            />
          </div>
        </div>
      </section>

      <section>
        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="editorial-eyebrow">Giảng viên nổi bật</p>
            <h2 className="section-title mt-3">Những giảng viên sinh viên đang xem</h2>
          </div>
          <Link to="/search">
            <Button variant="ghost">Xem tất cả</Button>
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {lecturersQuery.isLoading && Array.from({ length: 3 }).map((_, index) => <SkeletonCard key={index} />)}
          {!lecturersQuery.isLoading && (
            featuredLecturers.map((lecturer, index) => (
              <div className="relative h-[220px]" key={`featured-slot-${index}`}>
                <AnimatePresence initial={false}>
                  <motion.div
                    className="absolute inset-0"
                    key={lecturer.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{
                      duration: 0.85,
                      ease: [0.22, 1, 0.36, 1],
                      opacity: { duration: 0.85, ease: 'easeInOut' },
                    }}
                  >
                    <LecturerCard lecturer={lecturer} />
                  </motion.div>
                </AnimatePresence>
              </div>
            ))
          )}
          {!lecturersQuery.isLoading && lecturers.length === 0 && (
            <Card className="shadow-none md:col-span-2 lg:col-span-3">
              <p className="text-sm font-semibold text-muted">Chưa có giảng viên.</p>
            </Card>
          )}
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-4">
        {featureItems.map((item) => (
          <Card key={item.title} className="shadow-none">
            <div className="grid h-11 w-11 place-items-center rounded-2xl border border-line bg-[#f2f2ef] text-ink">
              <item.icon size={19} />
            </div>
            <h3 className="mt-5 text-lg font-black tracking-tight text-ink">{item.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{item.text}</p>
          </Card>
        ))}
      </section>

      <section className="grid gap-8 lg:grid-cols-[.65fr_1.35fr]">
        <div>
          <p className="editorial-eyebrow">Góc chia sẻ ẩn danh</p>
          <h2 className="section-title mt-3">Các đánh giá gần đây với đầy đủ thông tin để bạn cân nhắc.</h2>
          <p className="mt-4 max-w-md leading-7 text-charcoal">
            Đọc ngay những chi tiết mà sinh viên thực sự quan tâm: điểm danh, yêu cầu giáo trình, cách chấm điểm, tốc độ giảng dạy, và bí quyết để qua môn thành công.
          </p>
        </div>
        {reviewsQuery.isLoading ? (
          <div className="space-y-4">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : reviews.length > 0 ? (
          <RotatingReviewPair reviews={reviews} />
        ) : (
          <Card className="shadow-none">
            <p className="text-sm font-semibold text-muted">Chưa có đánh giá được hiển thị.</p>
          </Card>
        )}
      </section>

      <section>
        <Card className="grid items-center gap-6 border-white/10 bg-black text-white shadow-private md:grid-cols-3">
          <div className="md:col-span-2">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-white/55">An toàn & kiểm duyệt</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight">Ẩn danh nhưng vẫn có chuẩn mực.</h2>
            <p className="mt-3 max-w-2xl leading-7 text-white/70">
              Ẩn danh không có nghĩa là được công kích người khác. Báo cáo vi phạm, hướng dẫn cộng đồng
              và quy trình kiểm duyệt được thiết kế như một phần quan trọng của sản phẩm.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-[24px] border border-white/15 bg-white/10 p-5 text-sm font-semibold text-white">
            <Flag className="shrink-0" />
            Báo cáo vi phạm sẽ được chuyển đến công cụ kiểm duyệt.
          </div>
        </Card>
      </section>

      <footer className="border-t border-line py-10 text-sm font-medium text-muted">
        <div className="flex flex-wrap gap-6">
          <span>Giới thiệu</span>
          <span>Quyền riêng tư</span>
          <span>Quy định</span>
          <span>Điều khoản</span>
          <span>Liên hệ</span>
        </div>
      </footer>
    </div>
  );
}

function shuffleLecturers(items: Lecturer[]) {
  return [...items].sort(() => Math.random() - 0.5);
}

function pickFeaturedLecturers(lecturers: Lecturer[], currentIds: string[] = []) {
  if (lecturers.length <= 3) return shuffleLecturers(lecturers);

  const current = new Set(currentIds);
  const fresh = shuffleLecturers(lecturers.filter((lecturer) => !current.has(lecturer.id)));
  const fallback = shuffleLecturers(lecturers.filter((lecturer) => current.has(lecturer.id)));
  return [...fresh, ...fallback].slice(0, 3);
}

function HeroRatingStars() {
  return (
    <div className="mt-10 max-w-xl">
      <div className="flex items-center gap-3">
        {[1, 2, 3, 4, 5].map((rating) => (
          <button
            type="button"
            key={rating}
            className="group grid h-12 w-12 place-items-center rounded-2xl text-ink transition duration-200 hover:-translate-y-1 hover:scale-110 hover:bg-white/70 focus:outline-none focus:ring-4 focus:ring-black/10 sm:h-14 sm:w-14"
            aria-label={`${rating} sao`}
          >
            <Star
              className="transition duration-200 group-hover:rotate-[-8deg] group-hover:fill-current"
              size={43}
              strokeWidth={2.2}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
