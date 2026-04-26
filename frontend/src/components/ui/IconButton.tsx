import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'ghost' | 'surface' | 'accent' | 'danger';
  children: ReactNode;
}

const variants = {
  ghost: 'bg-transparent hover:bg-surface-2',
  surface: 'bg-surface-2 hover:bg-surface border border-border',
  accent: 'bg-accent text-accent-fg hover:brightness-110',
  danger: 'bg-danger text-white hover:brightness-110',
};

const sizes = {
  sm: 'h-10 w-10',
  md: 'h-11 w-11',
  lg: 'h-12 w-12',
};

export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { label, size = 'md', variant = 'ghost', className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      aria-label={label}
      title={label}
      {...rest}
      className={cn(
        'inline-flex items-center justify-center rounded-[var(--radius-input)] transition',
        'active:scale-[0.96] disabled:opacity-50 disabled:pointer-events-none',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {children}
    </button>
  );
});
