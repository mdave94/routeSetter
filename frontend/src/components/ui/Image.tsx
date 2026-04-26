import { useState, type ImgHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface Props extends ImgHTMLAttributes<HTMLImageElement> {
  fallback?: string;
}

export function Image({ src, alt, className, fallback, onError, ...rest }: Props) {
  const [errored, setErrored] = useState(false);
  const finalSrc = errored && fallback ? fallback : src;
  return (
    <img
      {...rest}
      src={finalSrc}
      alt={alt ?? ''}
      onError={(e) => {
        setErrored(true);
        onError?.(e);
      }}
      className={cn('block', className)}
    />
  );
}
