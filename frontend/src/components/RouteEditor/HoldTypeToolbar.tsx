import type { HoldType } from '@/types';
import { HOLD_TYPE_COLORS, HOLD_TYPE_LABELS } from '@/types';
import { cn } from '@/lib/cn';
import { Icon, IconButton } from '@/components/ui';

interface Props {
  active: HoldType;
  onChange: (t: HoldType) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const ORDER: HoldType[] = ['start', 'middle', 'top', 'foot'];

export function HoldTypeToolbar({ active, onChange, onUndo, onRedo, canUndo, canRedo }: Props) {
  return (
    <div className="flex items-center gap-1 px-2 py-2 bg-surface border-t border-border">
      <div className="flex flex-1 items-center gap-1 overflow-x-auto">
        {ORDER.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onChange(t)}
            className={cn(
              'flex items-center gap-2 h-11 px-3 rounded-[var(--radius-input)] border text-sm font-medium shrink-0',
              active === t
                ? 'border-accent bg-accent/15 text-text'
                : 'border-border bg-surface-2 text-text-muted',
            )}
          >
            <span
              className="w-3.5 h-3.5 rounded-full border-2"
              style={{ borderColor: HOLD_TYPE_COLORS[t] }}
            />
            {HOLD_TYPE_LABELS[t]}
          </button>
        ))}
      </div>
      <IconButton label="Undo" variant="surface" onClick={onUndo} disabled={!canUndo}>
        <Icon name="undo" />
      </IconButton>
      <IconButton label="Redo" variant="surface" onClick={onRedo} disabled={!canRedo}>
        <Icon name="redo" />
      </IconButton>
    </div>
  );
}
