import { create } from 'zustand';
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface ToastItem {
  id: number;
  message: string;
  tone?: 'info' | 'success' | 'danger';
  action?: { label: string; onClick: () => void };
  durationMs?: number;
}

interface ToastState {
  items: ToastItem[];
  push: (t: Omit<ToastItem, 'id'>) => number;
  dismiss: (id: number) => void;
}

let nextId = 1;

export const useToasts = create<ToastState>((set) => ({
  items: [],
  push: (t) => {
    const id = nextId++;
    set((s) => ({ items: [...s.items, { id, ...t }] }));
    return id;
  },
  dismiss: (id) => set((s) => ({ items: s.items.filter((t) => t.id !== id) })),
}));

export function toast(message: string, opts: Partial<Omit<ToastItem, 'id' | 'message'>> = {}) {
  return useToasts.getState().push({ message, ...opts });
}

export function ToastViewport() {
  const items = useToasts((s) => s.items);
  const dismiss = useToasts((s) => s.dismiss);
  return (
    <div
      aria-live="polite"
      className="fixed left-0 right-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 pointer-events-none"
    >
      <AnimatePresence>
        {items.map((t) => (
          <ToastView key={t.id} item={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastView({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  useEffect(() => {
    const timeout = setTimeout(onDismiss, item.durationMs ?? 4500);
    return () => clearTimeout(timeout);
  }, [item.durationMs, onDismiss]);

  const toneClass =
    item.tone === 'success'
      ? 'border-success/40'
      : item.tone === 'danger'
        ? 'border-danger/40'
        : 'border-border';

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 20, opacity: 0 }}
      className={`pointer-events-auto bg-surface border ${toneClass} rounded-[var(--radius-input)] px-4 py-2.5 text-sm flex items-center gap-3 shadow-lg`}
    >
      <span>{item.message}</span>
      {item.action && (
        <button
          type="button"
          onClick={() => {
            item.action!.onClick();
            onDismiss();
          }}
          className="text-accent font-medium"
        >
          {item.action.label}
        </button>
      )}
    </motion.div>
  );
}
