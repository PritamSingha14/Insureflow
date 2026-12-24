import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { ClaimTrackingResponse } from '../types/api';
import { StatusBadge } from './StatusBadge';
import { formatINR } from '../utils/format';

interface ClaimTimelineProps {
  tracking: ClaimTrackingResponse;
}

type VisualState = 'completed' | 'active' | 'warning' | 'rejected' | 'pending';

function resolveStageVisual(status: string): VisualState {
  const s = (status || '').toUpperCase();
  if (s === 'VERIFIED' || s === 'APPROVED' || s === 'COMPLETED') return 'completed';
  if (s === 'REJECTED' || s === 'FAILED') return 'rejected';
  if (s === 'MORE_DOCUMENTS_REQUIRED') return 'warning';
  if (s === 'UNDER_REVIEW' || s === 'READY' || s === 'PROCESSING') return 'active';
  return 'pending';
}

export function ClaimTimeline({ tracking }: ClaimTimelineProps) {
  const { stages } = tracking;

  const stageItems = [
    {
      step: 1,
      title: 'Policy Verification',
      subtitle: 'Policy ownership, validity & available coverage',
      status: stages.policyVerification.status,
      remarks: stages.policyVerification.remarks,
      icon: ShieldCheck,
    },
    {
      step: 2,
      title: 'Document Verification',
      subtitle: 'Accident photos & supporting estimates in S3',
      status: stages.documentVerification.status,
      remarks: stages.documentVerification.remarks,
      icon: FileCheck2,
    },
    {
      step: 3,
      title: 'Approval / Rejection',
      subtitle: 'Officer assessment & sanctioned amount',
      status: stages.approval.status,
      remarks: stages.approval.remarks,
      icon: CheckCircle2,
    },
    {
      step: 4,
      title: 'Payment / Settlement',
      subtitle: 'Simulated claim payout processing',
      status: stages.payment.status,
      remarks: stages.payment.paymentReference
        ? `Payment Reference: ${stages.payment.paymentReference}`
        : stages.payment.status === 'LOCKED'
          ? 'Unlocks automatically after claim approval.'
          : null,
      icon: CreditCard,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#101D33]/8 bg-[#F7F8F6]/70 p-4">
          <p className="text-xs font-semibold text-[#526174] uppercase">Claim Status</p>
          <div className="mt-2">
            <StatusBadge status={tracking.overallStatus} />
          </div>
        </div>
        <div className="rounded-xl border border-[#101D33]/8 bg-[#F7F8F6]/70 p-4">
          <p className="text-xs font-semibold text-[#526174] uppercase">Requested Amount</p>
          <p className="mt-1.5 font-display text-xl font-bold text-[#101D33] tabular-nums">
            {formatINR(tracking.requestedAmount)}
          </p>
        </div>
        <div className="rounded-xl border border-[#101D33]/8 bg-[#F7F8F6]/70 p-4">
          <p className="text-xs font-semibold text-[#526174] uppercase">Approved Amount</p>
          <p className="mt-1.5 font-display text-xl font-bold text-[#16865B] tabular-nums">
            {tracking.approvedAmount !== null ? formatINR(tracking.approvedAmount) : 'Pending'}
          </p>
        </div>
      </div>

      {/* Four-stage pipeline built strictly from individual stage statuses */}
      <div className="grid gap-4 lg:grid-cols-4">
        {stageItems.map((item, idx) => {
          const visual = resolveStageVisual(item.status);
          const Icon = item.icon;

          const cardTheme = {
            completed: 'border-[#16865B]/30 bg-[#16865B]/[0.03]',
            active: 'border-[#0F9F91]/40 bg-[#0F9F91]/[0.04] shadow-sm',
            warning: 'border-[#D69A36]/45 bg-[#D69A36]/[0.06]',
            rejected: 'border-[#D94F55]/35 bg-[#D94F55]/[0.04]',
            pending: 'border-[#101D33]/10 bg-white',
          }[visual];

          const badgeIcon = {
            completed: <CheckCircle2 className="h-5 w-5 text-[#16865B]" />,
            active: <Clock className="h-5 w-5 text-[#0F9F91]" />,
            warning: <AlertCircle className="h-5 w-5 text-[#D69A36]" />,
            rejected: <XCircle className="h-5 w-5 text-[#D94F55]" />,
            pending:
              item.status === 'LOCKED' ? (
                <Lock className="h-5 w-5 text-[#526174]" />
              ) : (
                <Icon className="h-5 w-5 text-[#526174]" />
              ),
          }[visual];

          return (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              className={`relative flex flex-col justify-between rounded-xl border p-4 ${cardTheme}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#526174]">
                    STAGE 0{item.step}
                  </span>
                  {badgeIcon}
                </div>
                <h4 className="mt-2 font-display text-sm font-bold text-[#101D33]">
                  {item.title}
                </h4>
                <p className="mt-0.5 text-xs text-[#526174]">{item.subtitle}</p>
              </div>

              <div className="mt-4 space-y-2 border-t border-[#101D33]/8 pt-3">
                <StatusBadge status={item.status} />
                {item.remarks && (
                  <p className="text-xs leading-relaxed text-[#101D33]/85">
                    {item.remarks}
                  </p>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
