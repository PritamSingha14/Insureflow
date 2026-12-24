import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Clock, Search, Send, Wallet } from 'lucide-react';
import { claimApi } from '../../api/claimApi';
import { paymentApi } from '../../api/paymentApi';
import { extractApiError } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ClaimTimeline } from '../../components/ClaimTimeline';
import { DocumentManager } from '../../components/DocumentManager';
import { StatusBadge } from '../../components/StatusBadge';
import { StatCardsSkeleton } from '../../components/LoadingSkeleton';
import { EmptyState, ErrorBanner } from '../../components/StateFeedback';
import { formatDateTime, formatEnumLabel, formatINR } from '../../utils/format';

export function ClaimTrackingPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlClaim = searchParams.get('claim') || '';
  const [claimInput, setClaimInput] = useState(urlClaim);
  const [selectedClaimRef, setSelectedClaimRef] = useState(urlClaim);

  const myClaimsQuery = useQuery({
    queryKey: ['customer-claims', user?.id],
    queryFn: () => claimApi.getCustomerClaims(user!.id, 0, 50),
    enabled: Boolean(user?.id),
  });

  // Derive active claim reference cleanly without effect-driven cascading state updates
  const activeClaimRef =
    selectedClaimRef || myClaimsQuery.data?.content?.[0]?.claimNumber || '';

  const trackingQuery = useQuery({
    queryKey: ['claim-tracking', activeClaimRef],
    queryFn: () => claimApi.getTracking(activeClaimRef),
    enabled: Boolean(activeClaimRef),
  });

  const claimQuery = useQuery({
    queryKey: ['claim', activeClaimRef],
    queryFn: () => claimApi.getClaim(activeClaimRef),
    enabled: Boolean(activeClaimRef),
  });

  const historyQuery = useQuery({
    queryKey: ['claim-history', activeClaimRef],
    queryFn: () => claimApi.getHistory(activeClaimRef),
    enabled: Boolean(activeClaimRef),
  });

  const paymentQuery = useQuery({
    queryKey: ['payment-by-claim', activeClaimRef],
    queryFn: () => paymentApi.getByClaim(activeClaimRef),
    enabled:
      Boolean(activeClaimRef) &&
      ['APPROVED', 'PAYMENT_PENDING', 'SETTLED'].includes(
        trackingQuery.data?.overallStatus || '',
      ),
    retry: false,
  });

  const submitDraftMutation = useMutation({
    mutationFn: (claimNumber: string) => claimApi.submitDraft(claimNumber),
    onSuccess: (updated) => {
      showToast({
        variant: 'success',
        title: `Claim ${updated.claimNumber} submitted`,
        description: 'Sent to the Review Officer queue.',
      });
      queryClient.invalidateQueries({ queryKey: ['claim-tracking', activeClaimRef] });
      queryClient.invalidateQueries({ queryKey: ['claim', activeClaimRef] });
      queryClient.invalidateQueries({ queryKey: ['claim-history', activeClaimRef] });
      queryClient.invalidateQueries({ queryKey: ['customer-claims'] });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Submit failed',
        description: extractApiError(err).message,
      });
    },
  });

  const handleSelectClaim = (ref: string) => {
    const clean = ref.trim();
    if (!clean) return;
    setSelectedClaimRef(clean);
    setClaimInput(clean);
    setSearchParams({ claim: clean });
  };

  const myClaims = myClaimsQuery.data?.content || [];
  const docStatus = trackingQuery.data?.stages.documentVerification.status;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#101D33]">
            Claim Progress & Document Portal
          </h1>
          <p className="mt-1 text-sm text-[#526174]">
            Live 4-stage tracking returned directly by Claim Service & Document Service.
          </p>
        </div>
      </div>

      {/* Selector + Search */}
      <div className="insure-card grid gap-3 rounded-2xl p-4 md:grid-cols-12">
        {myClaims.length > 0 && (
          <div className="md:col-span-5">
            <label className="block text-[11px] font-semibold text-[#526174] uppercase">
              Your Claims
            </label>
            <select
              value={activeClaimRef}
              onChange={(e) => handleSelectClaim(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#101D33]/15 bg-[#F7F8F6] px-3 py-2 text-sm text-[#101D33] focus:border-[#0F9F91] focus:bg-white focus:outline-none"
            >
              {myClaims.map((c) => (
                <option key={c.id} value={c.claimNumber}>
                  {c.claimNumber} — {formatEnumLabel(c.overallStatus)} ({formatINR(c.requestedAmount)})
                </option>
              ))}
            </select>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSelectClaim(claimInput);
          }}
          className={`flex items-end gap-2 ${myClaims.length > 0 ? 'md:col-span-7' : 'md:col-span-12'}`}
        >
          <div className="flex-1">
            <label className="block text-[11px] font-semibold text-[#526174] uppercase">
              Enter Claim Number
            </label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute top-2.5 left-3.5 h-4 w-4 text-[#526174]" />
              <input
                type="text"
                value={claimInput}
                onChange={(e) => setClaimInput(e.target.value)}
                placeholder="e.g. CLM-2026-000001"
                className="w-full rounded-xl border border-[#101D33]/15 bg-[#F7F8F6] py-2 pr-4 pl-10 font-mono text-sm text-[#101D33] focus:border-[#0F9F91] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#101D33] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#172A46]"
          >
            Track Claim
          </button>
        </form>
      </div>

      {!activeClaimRef ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="Select a claim to inspect"
          description="Choose one of your claims above or enter a claim number such as CLM-2026-000001."
        />
      ) : trackingQuery.isLoading ? (
        <StatCardsSkeleton count={4} />
      ) : trackingQuery.isError ? (
        <ErrorBanner
          title="Unable to load claim tracking"
          message={extractApiError(trackingQuery.error).message}
          onRetry={() => trackingQuery.refetch()}
        />
      ) : (
        trackingQuery.data && (
          <div className="space-y-6">
            {/* Attention Banner if More Documents Requested */}
            {docStatus === 'MORE_DOCUMENTS_REQUIRED' && (
              <div className="flex items-start gap-3 rounded-2xl border border-[#D69A36]/40 bg-[#D69A36]/10 p-5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6814]" />
                <div>
                  <h3 className="font-display text-sm font-bold text-[#101D33]">
                    Additional Documents Required by Review Officer
                  </h3>
                  <p className="mt-1 text-sm text-[#101D33]/85">
                    {trackingQuery.data.stages.documentVerification.remarks ||
                      'Please upload the requested supporting documents below to resume review.'}
                  </p>
                </div>
              </div>
            )}

            {/* Draft Submit Banner */}
            {trackingQuery.data.overallStatus === 'DRAFT' && (
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#0F9F91]/35 bg-[#0F9F91]/8 p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-bold text-[#101D33]">
                    This claim is currently saved as a DRAFT.
                  </p>
                  <p className="text-xs text-[#526174]">
                    Upload your accident documents below, then click Submit Claim to send it to Review Officers.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={submitDraftMutation.isPending}
                  onClick={() => submitDraftMutation.mutate(trackingQuery.data.claimNumber)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F9F91] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0c877b]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit Draft Claim
                </button>
              </div>
            )}

            {/* Main 4-Stage Visual Pipeline */}
            <div className="insure-card rounded-2xl p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[#0F9F91]">
                    {trackingQuery.data.claimNumber}
                  </span>
                  <h2 className="font-display text-lg font-bold text-[#101D33]">
                    Four-Stage Verification & Settlement Timeline
                  </h2>
                </div>
                {claimQuery.data && (
                  <span className="text-xs text-[#526174]">
                    Policy: <strong className="font-mono text-[#101D33]">{claimQuery.data.policyId}</strong> •{' '}
                    Updated {formatDateTime(claimQuery.data.updatedAt)}
                  </span>
                )}
              </div>

              <ClaimTimeline tracking={trackingQuery.data} />
            </div>

            {/* Simulated Payment Record (when created) */}
            {paymentQuery.data && (
              <div className="insure-card rounded-2xl p-6">
                <div className="flex items-center gap-2.5">
                  <Wallet className="h-5 w-5 text-[#16865B]" />
                  <h3 className="font-display text-base font-bold text-[#101D33]">
                    Simulated Settlement Summary
                  </h3>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-[#526174]">Payment Reference</p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#101D33]">
                      {paymentQuery.data.paymentReference}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#526174]">Approved Payout</p>
                    <p className="mt-1 text-sm font-bold text-[#16865B] tabular-nums">
                      {formatINR(paymentQuery.data.approvedAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#526174]">Payment Status</p>
                    <div className="mt-1">
                      <StatusBadge status={paymentQuery.data.paymentStatus} />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-[#526174]">Processed At</p>
                    <p className="mt-1 text-sm text-[#101D33]">
                      {formatDateTime(paymentQuery.data.processedAt)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Uploaded S3 Documents + Additional Upload Support */}
            <div className="insure-card rounded-2xl p-6">
              <h3 className="font-display text-base font-bold text-[#101D33]">
                Claim Evidence & S3 Documents
              </h3>
              <p className="mt-1 mb-4 text-xs text-[#526174]">
                Upload initial or requested supporting documents directly to your private Amazon S3 claim folder.
              </p>
              <DocumentManager
                claimIdOrNumber={trackingQuery.data.claimNumber}
                overallStatus={trackingQuery.data.overallStatus}
              />
            </div>

            {/* Audit History */}
            {historyQuery.data && historyQuery.data.length > 0 && (
              <div className="insure-card rounded-2xl p-6">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#0F9F91]" />
                  <h3 className="font-display text-base font-bold text-[#101D33]">
                    Stage Audit History
                  </h3>
                </div>
                <div className="mt-4 space-y-3">
                  {historyQuery.data.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-[#101D33]/8 bg-[#F7F8F6] px-4 py-3 text-xs sm:flex-row sm:items-center"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#101D33]">
                          {entry.stage}
                        </span>
                        <span className="mx-2 text-[#526174]">
                          {entry.oldStatus} → <strong>{entry.newStatus}</strong>
                        </span>
                        {entry.remarks && (
                          <p className="mt-0.5 text-[#526174]">{entry.remarks}</p>
                        )}
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-[#526174]">
                        {formatDateTime(entry.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
