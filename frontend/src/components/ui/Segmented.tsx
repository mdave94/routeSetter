import { cn } from '@/lib/cn';

interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  value: T;
  onChange: (v: T) => void;
  options: Option<T>[];
}

export function Segmented<T extends string>({ value, onChange, options }: Props<T>) {
  return (
    <div className="inline-flex p-1 bg-surface-2 border border-border rounded-[var(--radius-input)]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            'h-9 px-4 rounded-md text-sm font-medium transition',
            value === o.value
              ? 'bg-accent text-accent-fg'
              : 'text-text-muted hover:text-text',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
