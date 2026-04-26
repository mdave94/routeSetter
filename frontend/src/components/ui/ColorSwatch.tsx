import { COLOR_TAGS } from '@/types';
import { cn } from '@/lib/cn';

interface Props {
  value: string | null;
  onChange: (hex: string | null) => void;
  label?: string;
}

export function ColorSwatch({ value, onChange, label }: Props) {
  return (
    <div className="flex flex-col gap-2">
      {label && <span className="text-sm font-medium text-text-muted">{label}</span>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChange(null)}
          className={cn(
            'w-11 h-11 rounded-full border-2 flex items-center justify-center text-xs',
            value === null ? 'border-accent' : 'border-border',
            'bg-surface-2 text-text-muted',
          )}
          aria-label="No color"
        >
          —
        </button>
        {COLOR_TAGS.map((c) => (
          <button
            key={c.hex}
            type="button"
            onClick={() => onChange(c.hex)}
            aria-label={`${c.label} (${c.meaning})`}
            title={`${c.label} — ${c.meaning}`}
            className={cn(
              'w-11 h-11 rounded-full border-2 transition',
              value?.toLowerCase() === c.hex.toLowerCase() ? 'border-accent' : 'border-border',
            )}
            style={{ background: c.hex }}
          />
        ))}
      </div>
    </div>
  );
}
