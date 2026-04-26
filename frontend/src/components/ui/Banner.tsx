import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'info' | 'success' | 'warning' | 'danger';

const tones: Record<Tone, string> = {
  info: 'bg-surface-2 border-border text-text',
  success: 'bg-success/15 border-success/40 text-success',
  warning: 'bg-warning/15 border-warning/40 text-warning',
  danger: 'bg-danger/15 border-danger/40 text-danger',
};

export function Banner({
  tone = 'info',
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        'rounded-[var(--radius-input)] border px-3 py-2 text-sm',
        tones[tone],
        className,
      )}
    >
      {children}
    </div>
  );
}
