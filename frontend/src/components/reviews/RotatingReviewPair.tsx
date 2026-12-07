import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Review } from '../../types';
import { ReviewCard } from './ReviewCard';

type RotatingReviewPairProps = {
  reviews: Review[];
  intervalMs?: number;
};

function shuffleReviews(items: Review[]) {
  return [...items].sort(() => Math.random() - 0.5);
}

function pickPair(reviews: Review[], currentIds: string[] = []) {
  if (reviews.length <= 2) return shuffleReviews(reviews);

  const current = new Set(currentIds);
  const fresh = shuffleReviews(reviews.filter((review) => !current.has(review.id)));
  const fallback = shuffleReviews(reviews.filter((review) => current.has(review.id)));
  return [...fresh, ...fallback].slice(0, 2);
}

export function RotatingReviewPair({ reviews, intervalMs = 2500 }: RotatingReviewPairProps) {
  const initialReviews = useMemo(() => pickPair(reviews), [reviews]);
  const [visibleReviews, setVisibleReviews] = useState(initialReviews);

  useEffect(() => {
    setVisibleReviews(pickPair(reviews));
  }, [reviews]);

  useEffect(() => {
    if (reviews.length <= 2) return undefined;

    const interval = window.setInterval(() => {
      setVisibleReviews((currentReviews) =>
        pickPair(
          reviews,
          currentReviews.map((review) => review.id),
        ),
      );
    }, intervalMs);

    return () => window.clearInterval(interval);
  }, [reviews, intervalMs]);

  return (
    <div className="space-y-4">
      {visibleReviews.map((review, index) => (
        <div className="relative h-[430px]" key={`review-slot-${index}`}>
          <AnimatePresence initial={false}>
            <motion.div
              className="absolute inset-0"
              key={review.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{
                duration: 0.85,
                ease: [0.22, 1, 0.36, 1],
                opacity: { duration: 0.85, ease: 'easeInOut' },
              }}
            >
              <ReviewCard review={review} fixedHeight hideSaveReport />
            </motion.div>
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
