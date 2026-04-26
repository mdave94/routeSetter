import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { Stack, Row } from './Stack';
import { TextField } from './TextField';

interface Props {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** if provided, user must type this string to enable the confirm button */
  requireText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive,
  requireText,
  onConfirm,
  onCancel,
}: Props) {
  const [typed, setTyped] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTyped('');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const canConfirm = !requireText || typed === requireText;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-4"
          onClick={onCancel}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: 'spring', damping: 24, stiffness: 280 }}
            className="bg-surface border border-border rounded-[var(--radius-sheet)] w-full max-w-sm p-5"
          >
            <Stack gap="md">
              <Stack gap="sm">
                <h2 className="text-lg font-semibold">{title}</h2>
                {description && (
                  <div className="text-sm text-text-muted">{description}</div>
                )}
              </Stack>
              {requireText && (
                <TextField
                  ref={inputRef}
                  label={`Type "${requireText}" to confirm`}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                />
              )}
              <Row gap="sm" justify="end">
                <Button variant="ghost" onClick={onCancel}>
                  {cancelLabel}
                </Button>
                <Button
                  variant={destructive ? 'danger' : 'primary'}
                  onClick={onConfirm}
                  disabled={!canConfirm}
                >
                  {confirmLabel}
                </Button>
              </Row>
            </Stack>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
