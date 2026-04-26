import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface Props extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export const Card = forwardRef<HTMLDivElement, Props>(function Card(
  { interactive, className, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      {...rest}
      className={cn(
        'bg-surface border border-border rounded-[var(--radius-card)] overflow-hidden',
        interactive &&
          'transition active:scale-[0.99] hover:border-text-muted/30 cursor-pointer',
        className,
      )}
    />
  );
});
