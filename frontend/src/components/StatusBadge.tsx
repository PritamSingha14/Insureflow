import { formatEnumLabel } from '../utils/format';

type Tone = 'success' | 'warning' | 'danger' | 'teal' | 'navy' | 'neutral' | 'gold';

const STATUS_TONE: Record<string, Tone> = {
  // Positive / Completed states
  ACTIVE: 'success',
  VERIFIED: 'success',
  APPROVED: 'success',
  COMPLETED: 'success',
  SETTLED: 'success',

  // Active / In Progress states
  SUBMITTED: 'teal',
  IN_REVIEW: 'teal',
  UNDER_REVIEW: 'teal',
  PROCESSING: 'teal',
  READY: 'teal',
  ASSIGNED: 'teal',
  IN_PROGRESS: 'teal',

  // Attention / Pending states
  PENDING: 'warning',
  MORE_DOCUMENTS_REQUIRED: 'warning',
  MORE_INFO_REQUIRED: 'warning',
  PAYMENT_PENDING: 'gold',
  SUSPENDED: 'warning',

  // Negative / Terminal states
  REJECTED: 'danger',
  FAILED: 'danger',
  CANCELLED: 'danger',
  EXPIRED: 'neutral',

  // Neutral / Draft / Locked
  DRAFT: 'neutral',
  LOCKED: 'neutral',
};

const TONE_CLASSES: Record<Tone, { pill: string; dot: string }> = {
  success: {
    pill: 'bg-[#16865B]/10 text-[#16865B] border-[#16865B]/25',
    dot: 'bg-[#16865B]',
  },
  teal: {
    pill: 'bg-[#0F9F91]/10 text-[#0F9F91] border-[#0F9F91]/25',
    dot: 'bg-[#0F9F91]',
  },
  warning: {
    pill: 'bg-[#D69A36]/12 text-[#9A6814] border-[#D69A36]/30',
    dot: 'bg-[#D69A36]',
  },
  gold: {
    pill: 'bg-[#C6A66B]/15 text-[#7F6432] border-[#C6A66B]/35',
    dot: 'bg-[#C6A66B]',
  },
  danger: {
    pill: 'bg-[#D94F55]/10 text-[#D94F55] border-[#D94F55]/25',
    dot: 'bg-[#D94F55]',
  },
  navy: {
    pill: 'bg-[#172A46]/10 text-[#172A46] border-[#172A46]/20',
    dot: 'bg-[#172A46]',
  },
  neutral: {
    pill: 'bg-[#526174]/10 text-[#526174] border-[#526174]/20',
    dot: 'bg-[#526174]',
  },
};

interface StatusBadgeProps {
  status: string | null | undefined;
  className?: string;
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const key = (status || 'UNKNOWN').toUpperCase();
  const tone = STATUS_TONE[key] ?? 'neutral';
  const style = TONE_CLASSES[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight whitespace-nowrap ${style.pill} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {formatEnumLabel(key)}
    </span>
  );
}
