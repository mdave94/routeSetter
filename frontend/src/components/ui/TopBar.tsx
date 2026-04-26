import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface Props {
  title?: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string;
}

export function TopBar({ title, subtitle, leading, trailing, className }: Props) {
  return (
    <header
      className={cn(
        'flex items-center gap-2 px-3 h-14 bg-surface border-b border-border',
        className,
      )}
    >
      {leading && <div className="flex items-center">{leading}</div>}
      <div className="flex-1 min-w-0">
        {title && <h1 className="text-base font-semibold truncate">{title}</h1>}
        {subtitle && <p className="text-xs text-text-muted truncate">{subtitle}</p>}
      </div>
      {trailing && <div className="flex items-center gap-1">{trailing}</div>}
    </header>
  );
}

export function BottomBar({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 px-3 h-16 bg-surface border-t border-border',
        className,
      )}
    >
      {children}
    </div>
  );
}
