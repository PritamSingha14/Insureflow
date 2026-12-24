import { useState } from 'react';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CreditCard,
  Play,
  RotateCcw,
  Search,
} from 'lucide-react';
import { paymentApi } from '../../api/paymentApi';
import { reviewApi } from '../../api/reviewApi';
import { extractApiError } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import type { PaymentResponse } from '../../types/api';
import { StatusBadge } from '../../components/StatusBadge';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ErrorBanner } from '../../components/StateFeedback';
import { formatDateTime, formatINR } from '../../utils/format';

export function OfficerPaymentsPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialClaim = searchParams.get('claim') || '';
  const [lookupInput, setLookupInput] = useState(initialClaim || 'CLM-2026-000005');
  const [lookupMode, setLookupMode] = useState<'claim' | 'payment'>('claim');
  const [activeRef, setActiveRef] = useState(initialClaim || 'CLM-2026-000005');

  const [simulateFailure, setSimulateFailure] = useState(false);
  const [failureReason, setFailureReason] = useState('Simulated bank gateway timeout.');
  const [confirmAction, setConfirmAction] = useState<
    { mode: 'process' | 'retry'; payment: PaymentResponse } | null
  >(null);

  // Also load officer's assignments so any assigned approved/settled claims appear as quick chips
  const assignmentsQuery = useQuery({
    queryKey: ['officer-assignments'],
    queryFn: reviewApi.getMyAssignments,
  });

  const assignedPaymentQueries = useQueries({
    queries: (assignmentsQuery.data || []).map((asn) => ({
      queryKey: ['payment-by-claim', asn.claimId],
      queryFn: () => paymentApi.getByClaim(asn.claimId),
      retry: false,
    })),
  });

  const assignedPayments = assignedPaymentQueries
    .map((q) => q.data)
    .filter((p): p is PaymentResponse => Boolean(p));

  const paymentQuery = useQuery({
    queryKey: ['officer-payment-lookup', lookupMode, activeRef],
    queryFn: () =>
      lookupMode === 'claim'
        ? paymentApi.getByClaim(activeRef)
        : paymentApi.getById(activeRef),
    enabled: Boolean(activeRef),
    retry: false,
  });

  const processMutation = useMutation({
    mutationFn: (item: { mode: 'process' | 'retry'; payment: PaymentResponse }) => {
      const payload = {
        simulateFailure,
        failureReason: simulateFailure ? failureReason.trim() || undefined : undefined,
      };
      return item.mode === 'process'
        ? paymentApi.processPayment(item.payment.id, payload)
        : paymentApi.retryPayment(item.payment.id, payload);
    },
    onSuccess: (updated) => {
      setConfirmAction(null);
      showToast({
        variant: updated.paymentStatus === 'COMPLETED' ? 'success' : 'warning',
        title: `Payment ${updated.paymentReference}: ${updated.paymentStatus}`,
        description:
          updated.paymentStatus === 'COMPLETED'
            ? 'Simulated settlement completed and claim updated.'
            : 'Simulated payout marked FAILED. You can retry settlement safely.',
      });
      queryClient.invalidateQueries({ queryKey: ['officer-payment-lookup'] });
      queryClient.invalidateQueries({ queryKey: ['payment-by-claim'] });
      queryClient.invalidateQueries({ queryKey: ['officer-claim-review'] });
    },
    onError: (err) => {
      setConfirmAction(null);
      showToast({
        variant: 'error',
        title: 'Payment action failed',
        description: extractApiError(err).message,
      });
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const val = lookupInput.trim();
    if (!val) return;
    setActiveRef(val);
    if (lookupMode === 'claim') {
      setSearchParams({ claim: val });
    }
  };

  const payment = paymentQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#101D33]">
          Simulated Payment Settlement
        </h1>
        <p className="mt-1 text-sm text-[#526174]">
          Process ready claim payouts or retry failed simulated settlements idempotently.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-[#C6A66B]/40 bg-[#C6A66B]/10 p-4 text-xs text-[#5B451D]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6814]" />
        <div>
          <strong>Simulated Settlement Mode:</strong> All payment operations execute inside InsureFlow Payment Service without real banking transfers.
        </div>
      </div>

      {/* Quick lookup bar */}
      <form
        onSubmit={handleSearch}
        className="insure-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
      >
        <select
          value={lookupMode}
          onChange={(e) => setLookupMode(e.target.value as 'claim' | 'payment')}
          className="rounded-xl border border-[#101D33]/15 bg-[#F7F8F6] px-3 py-2.5 text-xs font-semibold text-[#101D33] focus:border-[#0F9F91] focus:outline-none"
        >
          <option value="claim">By Claim # / ID</option>
          <option value="payment">By Payment ID</option>
        </select>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#526174]" />
          <input
            type="text"
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder={
              lookupMode === 'claim'
                ? 'Enter Claim Number (e.g. CLM-2026-000005)'
                : 'Enter Payment ID (e.g. pay-seed-000001)'
            }
            className="w-full rounded-xl border border-[#101D33]/15 bg-[#F7F8F6] py-2.5 pr-4 pl-10 font-mono text-sm text-[#101D33] focus:border-[#0F9F91] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-[#101D33] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#172A46]"
        >
          Load Payment
        </button>
      </form>

      {/* Assigned Claims Quick Picks */}
      {assignedPayments.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#526174]">My Assigned Payouts:</span>
          {assignedPayments.map((ap) => (
            <button
              key={ap.id}
              type="button"
              onClick={() => {
                setLookupMode('claim');
                setLookupInput(ap.claimNumber);
                setActiveRef(ap.claimNumber);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[#101D33]/12 bg-white px-3 py-1.5 font-mono text-xs text-[#101D33] hover:border-[#0F9F91]"
            >
              {ap.claimNumber}
              <StatusBadge status={ap.paymentStatus} />
            </button>
          ))}
        </div>
      )}

      {paymentQuery.isLoading && (
        <div className="insure-card h-44 animate-pulse rounded-2xl p-6" />
      )}

      {paymentQuery.isError && (
        <ErrorBanner
          title="Payment record not found"
          message={extractApiError(paymentQuery.error).message}
          onRetry={() => paymentQuery.refetch()}
        />
      )}

      {payment && (
        <div className="insure-card space-y-6 rounded-2xl p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[#101D33]/8 pb-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F9F91]/12 text-[#0F9F91]">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <p className="font-mono text-xs text-[#526174]">
                  Payment ID: {payment.id}
                </p>
                <h2 className="font-display text-xl font-bold text-[#101D33]">
                  {payment.paymentReference}
                </h2>
              </div>
            </div>
            <StatusBadge status={payment.paymentStatus} />
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-[#F7F8F6] p-4">
              <p className="text-xs text-[#526174]">Claim Number</p>
              <p className="mt-1 font-mono text-sm font-bold text-[#101D33]">
                {payment.claimNumber}
              </p>
            </div>
            <div className="rounded-xl bg-[#F7F8F6] p-4">
              <p className="text-xs text-[#526174]">Approved Payout</p>
              <p className="mt-1 font-display text-lg font-bold text-[#16865B] tabular-nums">
                {formatINR(payment.approvedAmount)}
              </p>
            </div>
            <div className="rounded-xl bg-[#F7F8F6] p-4">
              <p className="text-xs text-[#526174]">Customer ID</p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#101D33]">
                {payment.customerId}
              </p>
            </div>
            <div className="rounded-xl bg-[#F7F8F6] p-4">
              <p className="text-xs text-[#526174]">Attempt Count</p>
              <p className="mt-1 font-display text-lg font-bold text-[#101D33]">
                {payment.attempts?.length ?? 0}
              </p>
            </div>
          </div>

          {/* Action Controls */}
          {(payment.paymentStatus === 'READY' || payment.paymentStatus === 'FAILED') && (
            <div className="space-y-4 rounded-xl border border-[#101D33]/10 bg-[#F7F8F6] p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <label className="flex items-center gap-2 text-xs font-semibold text-[#101D33]">
                  <input
                    type="checkbox"
                    checked={simulateFailure}
                    onChange={(e) => setSimulateFailure(e.target.checked)}
                    className="h-4 w-4 rounded border-[#101D33]/30 text-[#D94F55]"
                  />
                  Simulate Gateway Failure (for testing retry recovery)
                </label>

                {simulateFailure && (
                  <input
                    type="text"
                    value={failureReason}
                    onChange={(e) => setFailureReason(e.target.value)}
                    placeholder="Failure reason..."
                    className="flex-1 rounded-lg border border-[#101D33]/15 bg-white px-3 py-1.5 text-xs text-[#101D33]"
                  />
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                {payment.paymentStatus === 'READY' && (
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ mode: 'process', payment })}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0F9F91] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0c877b]"
                  >
                    <Play className="h-4 w-4" />
                    Process Simulated Payment
                  </button>
                )}

                {payment.paymentStatus === 'FAILED' && (
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ mode: 'retry', payment })}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#101D33] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#172A46]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Retry Failed Payment
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Attempts Audit Table */}
          <div>
            <h3 className="font-display text-sm font-bold text-[#101D33]">
              Payment Attempt History
            </h3>
            {!payment.attempts || payment.attempts.length === 0 ? (
              <p className="mt-2 text-xs text-[#526174]">
                No processing attempts executed yet.
              </p>
            ) : (
              <div className="mt-2 overflow-hidden rounded-xl border border-[#101D33]/10">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F7F8F6] font-semibold text-[#526174] uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Attempt #</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Details / Failure Reason</th>
                      <th className="px-4 py-2.5">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#101D33]/6">
                    {payment.attempts.map((att) => (
                      <tr key={att.id}>
                        <td className="px-4 py-2.5 font-mono font-bold text-[#101D33]">
                          #{att.attemptNumber}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={att.status} />
                        </td>
                        <td className="px-4 py-2.5 text-[#526174]">
                          {att.failureReason || 'Simulated settlement succeeded'}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[#526174]">
                          {formatDateTime(att.attemptedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.mode === 'retry'
            ? 'Retry simulated payment?'
            : 'Execute simulated payment?'
        }
        description={
          simulateFailure
            ? `This will run payment ${confirmAction?.payment.paymentReference} with simulateFailure=true so it fails safely for retry verification.`
            : `This will execute simulated payout of ${formatINR(confirmAction?.payment.approvedAmount)} for claim ${confirmAction?.payment.claimNumber} and mark the claim SETTLED.`
        }
        confirmLabel={confirmAction?.mode === 'retry' ? 'Retry Settlement' : 'Process Settlement'}
        tone={simulateFailure ? 'danger' : 'primary'}
        isPending={processMutation.isPending}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => confirmAction && processMutation.mutate(confirmAction)}
      />
    </div>
  );
}
