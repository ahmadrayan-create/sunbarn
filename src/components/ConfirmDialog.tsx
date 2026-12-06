import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDestructive = false,
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (!loading) onConfirm();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      confirmRef.current?.focus();
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [open, loading, onConfirm, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-desc"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-milk border border-hairline rounded-[2px] p-6 max-w-md w-full shadow-lg space-y-5 text-ink"
      >
        <div className="space-y-2">
          <h2 id="confirm-title" className="font-serif text-xl font-medium">
            {title}
          </h2>
          <p id="confirm-desc" className="text-sm text-muted leading-relaxed">
            {message}
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-hairline">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="min-h-[44px] px-4 py-2 border border-hairline bg-milk rounded-[2px] text-sm font-medium hover:border-ink transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`min-h-[44px] px-5 py-2 rounded-[2px] text-sm font-medium text-milk transition-colors cursor-pointer disabled:opacity-50 ${
              isDestructive
                ? 'bg-alert-red hover:bg-alert-red/90'
                : 'bg-ink hover:bg-barn-blue'
            }`}
          >
            {loading ? 'Please wait…' : confirmText}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
