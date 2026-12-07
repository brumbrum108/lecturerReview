import { HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const classNames = typeof className === 'string' ? className : '';
  const hasDarkBackground = /\bbg-(black|ink|charcoal|private|veil)\b/.test(classNames);

  return (
    <div
      className={cn(
        'rounded-[28px] border p-6 shadow-soft',
        hasDarkBackground ? 'border-white/10 text-white' : 'border-line bg-[#fbfbf8] text-[#111111]',
        className,
      )}
      {...props}
    />
  );
}
