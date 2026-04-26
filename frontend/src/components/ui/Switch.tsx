import { useId } from 'react';
import { cn } from '@/lib/cn';

interface Props {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  disabled?: boolean;
}

export function Switch({ checked, onChange, label, disabled }: Props) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn(
        'inline-flex items-center gap-3 select-none',
        disabled && 'opacity-50 pointer-events-none',
      )}
    >
      <span
        className={cn(
          'relative w-11 h-6 rounded-full transition border',
          checked ? 'bg-accent border-accent' : 'bg-surface-2 border-border',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition shadow',
            checked && 'translate-x-5',
          )}
        />
      </span>
      {label && <span className="text-sm text-text">{label}</span>}
      <input
        id={id}
        type="checkbox"
        className="sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}
