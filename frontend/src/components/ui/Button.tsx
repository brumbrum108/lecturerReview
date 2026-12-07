import { ButtonHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export function Button({
  className,
  variant = 'primary',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }) {
  const styles =
    variant === 'primary'
      ? 'border border-white/10 bg-ink text-white shadow-soft hover:bg-charcoal'
      : variant === 'danger'
        ? 'border border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100'
        : 'border border-line bg-[#ededeb] text-ink hover:border-neutral-300 hover:bg-white';

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold transition duration-200 hover:-translate-y-0.5 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50',
        styles,
        className,
      )}
      {...props}
    />
  );
}
