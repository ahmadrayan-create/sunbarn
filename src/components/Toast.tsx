import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckIcon } from './Pictograms';

export interface ToastMessage {
  id: string;
  type: 'saved' | 'deleted' | 'error' | 'info';
  message: string;
  undoAction?: () => void;
  retryAction?: () => void;
  duration?: number;
}

interface ToastContextType {
  showToast: (opts: Omit<ToastMessage, 'id'>) => void;
  showSaved: (msg?: string) => void;
  showDeleted: (what: string, onUndo: () => void) => void;
  showError: (msg: string, onRetry?: () => void) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((opts: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const duration = opts.duration ?? (opts.undoAction ? 6000 : 3500);
    const newToast: ToastMessage = { ...opts, id, duration };

    setToasts((prev) => [...prev, newToast]);

    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, [removeToast]);

  const showSaved = useCallback((msg = 'Saved ✓') => {
    showToast({ type: 'saved', message: msg, duration: 3000 });
  }, [showToast]);

  const showDeleted = useCallback((what: string, onUndo: () => void) => {
    showToast({
      type: 'deleted',
      message: `${what} deleted`,
      undoAction: onUndo,
      duration: 6000,
    });
  }, [showToast]);

  const showError = useCallback((msg: string, onRetry?: () => void) => {
    showToast({
      type: 'error',
      message: msg,
      retryAction: onRetry,
      duration: 6000,
    });
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, showSaved, showDeleted, showError }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-4 inset-x-0 z-50 flex flex-col items-center pointer-events-none md:items-end md:right-6 md:inset-x-auto space-y-2 px-4"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto min-w-[260px] max-w-md w-full border rounded-[2px] p-3.5 shadow-md flex items-center justify-between gap-3 font-mono-tabular text-xs ${
                toast.type === 'error'
                  ? 'border-alert-red bg-dawn text-alert-red'
                  : toast.type === 'deleted'
                    ? 'border-ink bg-milk-2 text-ink'
                    : 'border-hairline bg-ink text-milk'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {toast.type === 'saved' && <CheckIcon className="w-4 h-4 text-grass shrink-0" />}
                <span className="truncate font-medium">{toast.message}</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {toast.undoAction && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.undoAction?.();
                      removeToast(toast.id);
                    }}
                    className="underline underline-offset-2 font-semibold cursor-pointer hover:opacity-80"
                  >
                    Undo
                  </button>
                )}
                {toast.retryAction && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.retryAction?.();
                      removeToast(toast.id);
                    }}
                    className="underline underline-offset-2 font-semibold cursor-pointer hover:opacity-80"
                  >
                    Retry
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="opacity-70 hover:opacity-100 cursor-pointer p-1"
                  aria-label="Close notification"
                >
                  ✕
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
