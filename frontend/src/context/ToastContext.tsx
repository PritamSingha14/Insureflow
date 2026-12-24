import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        removeToast(id);
      }, 4500);
    },
    [removeToast],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            const styles: Record<ToastVariant, string> = {
              success: 'border-[#16865B]/25 bg-white text-[#101D33]',
              error: 'border-[#D94F55]/30 bg-white text-[#101D33]',
              warning: 'border-[#D69A36]/30 bg-white text-[#101D33]',
              info: 'border-[#0F9F91]/25 bg-white text-[#101D33]',
            };
            const iconMap: Record<ToastVariant, ReactNode> = {
              success: <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16865B]" />,
              error: <AlertCircle className="h-5 w-5 shrink-0 text-[#D94F55]" />,
              warning: <AlertCircle className="h-5 w-5 shrink-0 text-[#D69A36]" />,
              info: <Info className="h-5 w-5 shrink-0 text-[#0F9F91]" />,
            };

            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.96 }}
                className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-lg ${styles[toast.variant]}`}
              >
                {iconMap[toast.variant]}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#101D33]">{toast.title}</p>
                  {toast.description && (
                    <p className="mt-0.5 text-xs leading-relaxed text-[#526174]">
                      {toast.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="rounded-md p-1 text-[#526174] transition hover:bg-[#F7F8F6] hover:text-[#101D33]"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
