export const SkeletonCard = () => <div className="h-56 animate-pulse rounded-[28px] border border-line bg-white/70" />;

export const EmptyState = ({ title, text }: { title: string; text: string }) => (
  <div className="rounded-[28px] border border-dashed border-line bg-white/60 p-8 text-center">
    <h3 className="text-lg font-bold text-ink">{title}</h3>
    <p className="mt-2 text-muted">{text}</p>
  </div>
);
