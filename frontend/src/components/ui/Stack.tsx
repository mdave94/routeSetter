import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type Gap = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
const gaps: Record<Gap, string> = {
  none: 'gap-0',
  xs: 'gap-1',
  sm: 'gap-2',
  md: 'gap-3',
  lg: 'gap-4',
  xl: 'gap-6',
};

interface Props extends HTMLAttributes<HTMLDivElement> {
  gap?: Gap;
  align?: 'start' | 'center' | 'end' | 'stretch';
}

export const Stack = forwardRef<HTMLDivElement, Props>(function Stack(
  { gap = 'md', align = 'stretch', className, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      {...rest}
      className={cn('flex flex-col', gaps[gap], `items-${align}`, className)}
    />
  );
});

export const Row = forwardRef<HTMLDivElement, Props & { justify?: 'start' | 'center' | 'end' | 'between' }>(
  function Row({ gap = 'md', align = 'center', justify = 'start', className, ...rest }, ref) {
    const justifies = {
      start: 'justify-start',
      center: 'justify-center',
      end: 'justify-end',
      between: 'justify-between',
    } as const;
    return (
      <div
        ref={ref}
        {...rest}
        className={cn('flex', gaps[gap], `items-${align}`, justifies[justify], className)}
      />
    );
  },
);
