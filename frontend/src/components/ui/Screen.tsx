import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface Props extends HTMLAttributes<HTMLDivElement> {
  topBar?: ReactNode;
  bottomBar?: ReactNode;
  scroll?: boolean;
  padded?: boolean;
}

export function Screen({
  topBar,
  bottomBar,
  scroll = true,
  padded = true,
  className,
  children,
  ...rest
}: Props) {
  return (
    <div
      {...rest}
      className={cn('flex flex-col h-full bg-bg text-text', className)}
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {topBar}
      <main
        className={cn(
          'flex-1 min-h-0',
          scroll && 'overflow-y-auto',
          padded && 'px-4 py-4',
        )}
      >
        {children}
      </main>
      {bottomBar}
    </div>
  );
}
