export function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-line bg-[#f2f2ef] px-3 py-1 text-xs font-semibold text-charcoal">
      {children}
    </span>
  );
}
