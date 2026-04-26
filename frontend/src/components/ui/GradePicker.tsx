import { GRADES_V } from '@/types';
import { cn } from '@/lib/cn';

interface Props {
  value: string | null;
  onChange: (grade: string | null) => void;
  label?: string;
}

export function GradePicker({ value, onChange, label }: Props) {
  return (
    <div className="flex flex-col gap-2">
      {label && <span className="text-sm font-medium text-text-muted">{label}</span>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChange(null)}
          className={cn(
            'h-10 px-3 rounded-[var(--radius-input)] border text-sm',
            value === null
              ? 'border-accent bg-accent/10 text-text'
              : 'border-border bg-surface-2 text-text-muted',
          )}
        >
          —
        </button>
        {GRADES_V.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => onChange(g)}
            className={cn(
              'h-10 min-w-[48px] px-3 rounded-[var(--radius-input)] border text-sm font-medium',
              value === g
                ? 'border-accent bg-accent/10 text-text'
                : 'border-border bg-surface-2 text-text',
            )}
          >
            {g}
          </button>
        ))}
      </div>
    </div>
  );
}
