import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ShieldCheck, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  isPending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  isPending = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#101D33]/55 backdrop-blur-[2px]"
            onClick={() => !isPending && onCancel()}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="insure-card-elevated relative z-10 w-full max-w-md rounded-2xl p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
          >
            <button
              type="button"
              onClick={onCancel}
              disabled={isPending}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-[#526174] hover:bg-[#F7F8F6] hover:text-[#101D33] disabled:opacity-50"
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  tone === 'danger'
                    ? 'bg-[#D94F55]/10 text-[#D94F55]'
                    : 'bg-[#0F9F91]/10 text-[#0F9F91]'
                }`}
              >
                {tone === 'danger' ? (
                  <AlertCircle className="h-5 w-5" />
                ) : (
                  <ShieldCheck className="h-5 w-5" />
                )}
              </div>
              <div>
                <h3
                  id="confirm-dialog-title"
                  className="font-display text-lg font-bold text-[#101D33]"
                >
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#526174]">
                  {description}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                disabled={isPending}
                className="rounded-lg border border-[#101D33]/15 bg-white px-4 py-2 text-sm font-semibold text-[#101D33] transition hover:bg-[#F7F8F6] disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={isPending}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition active:scale-[0.98] disabled:opacity-60 ${
                  tone === 'danger'
                    ? 'bg-[#D94F55] hover:bg-[#c34147]'
                    : 'bg-[#0F9F91] hover:bg-[#0c877b]'
                }`}
              >
                {isPending && (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                )}
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
