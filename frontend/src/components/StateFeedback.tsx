import type { ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="insure-card flex flex-col items-center justify-center rounded-xl px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F9F91]/10 text-[#0F9F91]">
        {icon}
      </div>
      <h3 className="mt-4 font-display text-base font-bold text-[#101D33]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#526174]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorBanner({
  title = 'Unable to load data',
  message,
  onRetry,
}: ErrorBannerProps) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[#D94F55]/25 bg-[#D94F55]/5 p-5 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D94F55]" />
        <div>
          <p className="text-sm font-semibold text-[#101D33]">{title}</p>
          <p className="mt-0.5 text-sm text-[#526174]">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#101D33]/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#101D33] transition hover:bg-[#F7F8F6]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  accent?: 'teal' | 'navy' | 'gold' | 'success' | 'warning';
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = 'teal',
}: StatCardProps) {
  const accentBg = {
    teal: 'bg-[#0F9F91]/10 text-[#0F9F91]',
    navy: 'bg-[#172A46]/10 text-[#172A46]',
    gold: 'bg-[#C6A66B]/18 text-[#7F6432]',
    success: 'bg-[#16865B]/10 text-[#16865B]',
    warning: 'bg-[#D69A36]/15 text-[#9A6814]',
  }[accent];

  return (
    <div className="insure-card group rounded-xl p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#526174] uppercase">
            {label}
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[#101D33] tabular-nums">
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-lg transition group-hover:scale-105 ${accentBg}`}
        >
          {icon}
        </div>
      </div>
      {hint && <p className="mt-3 text-xs text-[#526174]">{hint}</p>}
    </div>
  );
}
