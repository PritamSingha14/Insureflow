import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  CreditCard,
  FileSearch,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { reviewApi } from '../../api/reviewApi';
import { paymentApi } from '../../api/paymentApi';
import { extractApiError } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { DocumentManager } from '../../components/DocumentManager';
import { StatusBadge } from '../../components/StatusBadge';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { StatCardsSkeleton } from '../../components/LoadingSkeleton';
import { ErrorBanner } from '../../components/StateFeedback';
import { formatDate, formatDateTime, formatEnumLabel, formatINR } from '../../utils/format';

type PendingDecisionModal =
  | { kind: 'POLICY'; decision: 'VERIFIED' | 'REJECTED' }
  | {
      kind: 'DOCUMENT';
      decision: 'VERIFIED' | 'MORE_DOCUMENTS_REQUIRED' | 'REJECTED';
    }
  | { kind: 'APPROVAL'; decision: 'APPROVED' | 'REJECTED' }
  | null;

export function ClaimReviewWorkspacePage() {
  const { claimId = '' } = useParams();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [policyRemarks, setPolicyRemarks] = useState('');
  const [documentRemarks, setDocumentRemarks] = useState('');
  const [approvalRemarks, setApprovalRemarks] = useState('');
  const [approvedAmountInput, setApprovedAmountInput] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingDecisionModal>(null);

  const detailsQuery = useQuery({
    queryKey: ['officer-claim-review', claimId],
    queryFn: () => reviewApi.getClaimDetails(claimId),
    enabled: Boolean(claimId),
  });

  const claim = detailsQuery.data?.claim;
  const policy = detailsQuery.data?.policy;
  const reviewHistory = detailsQuery.data?.reviewHistory || [];
  const assignment = detailsQuery.data?.assignment;

  const approvedAmount =
    approvedAmountInput !== null
      ? approvedAmountInput
      : claim
        ? String(claim.requestedAmount)
        : '';

  const paymentQuery = useQuery({
    queryKey: ['payment-by-claim', claim?.claimNumber],
    queryFn: () => paymentApi.getByClaim(claim!.claimNumber),
    enabled:
      Boolean(claim?.claimNumber) && claim?.approvalStatus === 'APPROVED',
    retry: false,
  });

  const invalidateAllReviewQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['officer-claim-review', claimId] });
    queryClient.invalidateQueries({ queryKey: ['officer-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['officer-pending'] });
    queryClient.invalidateQueries({ queryKey: ['officer-assignments'] });
    queryClient.invalidateQueries({ queryKey: ['documents'] });
    if (claim?.claimNumber) {
      queryClient.invalidateQueries({ queryKey: ['payment-by-claim', claim.claimNumber] });
    }
  };

  const assignMutation = useMutation({
    mutationFn: () => reviewApi.assignClaim(claimId),
    onSuccess: () => {
      showToast({
        variant: 'success',
        title: 'Claim assigned',
        description: 'Added to your assigned officer queue.',
      });
      invalidateAllReviewQueries();
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Assignment failed',
        description: extractApiError(err).message,
      });
    },
  });

  const decisionMutation = useMutation({
    mutationFn: async (modal: NonNullable<PendingDecisionModal>) => {
      if (modal.kind === 'POLICY') {
        return reviewApi.verifyPolicy(claimId, {
          decision: modal.decision,
          remarks: policyRemarks.trim() || undefined,
        });
      }
      if (modal.kind === 'DOCUMENT') {
        return reviewApi.verifyDocuments(claimId, {
          decision: modal.decision,
          remarks: documentRemarks.trim() || undefined,
        });
      }
      return reviewApi.approveOrReject(claimId, {
        decision: modal.decision,
        approvedAmount:
          modal.decision === 'APPROVED' ? Number(approvedAmount) : undefined,
        remarks: approvalRemarks.trim() || undefined,
      });
    },
    onSuccess: (res) => {
      showToast({
        variant: 'success',
        title: `Decision recorded: ${formatEnumLabel(res.decision)}`,
        description: res.payment
          ? `Payment ${res.payment.paymentReference} created with status ${res.payment.paymentStatus}.`
          : res.paymentInitiationPending
            ? 'Approval saved, but Payment Service was unavailable. Use Retry Payment Initiation.'
            : 'Claim state & Redis dashboard cache updated.',
      });
      setPendingAction(null);
      invalidateAllReviewQueries();
    },
    onError: (err) => {
      setPendingAction(null);
      showToast({
        variant: 'error',
        title: 'Review decision rejected',
        description: extractApiError(err).message,
      });
    },
  });

  const retryInitMutation = useMutation({
    mutationFn: () => reviewApi.retryPaymentInitiation(claimId),
    onSuccess: (res) => {
      showToast({
        variant: 'success',
        title: 'Payment initiated',
        description: `Payment ${res.payment?.paymentReference || ''} is ready.`,
      });
      invalidateAllReviewQueries();
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Payment initiation unavailable',
        description: extractApiError(err).message,
      });
    },
  });

  const handleOpenPolicyDecision = (decision: 'VERIFIED' | 'REJECTED') => {
    if (decision === 'REJECTED' && !policyRemarks.trim()) {
      showToast({
        variant: 'warning',
        title: 'Remarks required',
        description: 'Provide written remarks when rejecting a policy.',
      });
      return;
    }
    setPendingAction({ kind: 'POLICY', decision });
  };

  const handleOpenDocDecision = (
    decision: 'VERIFIED' | 'MORE_DOCUMENTS_REQUIRED' | 'REJECTED',
  ) => {
    if (
      (decision === 'MORE_DOCUMENTS_REQUIRED' || decision === 'REJECTED') &&
      !documentRemarks.trim()
    ) {
      showToast({
        variant: 'warning',
        title: 'Remarks required',
        description:
          'Provide clear remarks explaining missing documents or rejection reason.',
      });
      return;
    }
    setPendingAction({ kind: 'DOCUMENT', decision });
  };

  const handleOpenApprovalDecision = (decision: 'APPROVED' | 'REJECTED') => {
    if (decision === 'REJECTED') {
      if (!approvalRemarks.trim()) {
        showToast({
          variant: 'warning',
          title: 'Remarks required',
          description: 'Remarks are mandatory when rejecting a claim.',
        });
        return;
      }
      setPendingAction({ kind: 'APPROVAL', decision: 'REJECTED' });
      return;
    }

    const num = Number(approvedAmount);
    if (!Number.isFinite(num) || num <= 0) {
      showToast({
        variant: 'warning',
        title: 'Invalid amount',
        description: 'Approved amount must be greater than ₹0.',
      });
      return;
    }
    if (claim && num > claim.requestedAmount) {
      showToast({
        variant: 'warning',
        title: 'Exceeds requested amount',
        description: `Cannot approve more than requested ${formatINR(claim.requestedAmount)}.`,
      });
      return;
    }
    if (policy && num > policy.availableCoverageAmount) {
      showToast({
        variant: 'warning',
        title: 'Exceeds available coverage',
        description: `Available policy coverage is ${formatINR(policy.availableCoverageAmount)}.`,
      });
      return;
    }
    setPendingAction({ kind: 'APPROVAL', decision: 'APPROVED' });
  };

  const hasPendingPaymentInit = reviewHistory.some(
    (h) => h.paymentInitiationPending,
  );

  if (detailsQuery.isLoading) {
    return <StatCardsSkeleton count={4} />;
  }

  if (detailsQuery.isError || !claim || !policy) {
    return (
      <div className="space-y-4">
        <Link
          to="/officer/queue"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F9F91] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Queue
        </Link>
        <ErrorBanner
          title="Unable to load review workspace"
          message={
            detailsQuery.error
              ? extractApiError(detailsQuery.error).message
              : 'Claim review record not found.'
          }
          onRetry={() => detailsQuery.refetch()}
        />
      </div>
    );
  }

  const isClosed =
    claim.overallStatus === 'REJECTED' || claim.overallStatus === 'SETTLED';
  const canApprove =
    claim.policyStatus === 'VERIFIED' &&
    claim.documentStatus === 'VERIFIED' &&
    claim.approvalStatus !== 'APPROVED' &&
    claim.approvalStatus !== 'REJECTED';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/officer/queue"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F9F91] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Pending Queue
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold text-[#101D33]">
              Claim Review: <span className="font-mono">{claim.claimNumber}</span>
            </h1>
            <StatusBadge status={claim.overallStatus} />
          </div>
          <p className="mt-1 text-xs text-[#526174]">
            Customer: <span className="font-mono font-semibold">{claim.customerId}</span> •{' '}
            Submitted {formatDateTime(claim.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {assignment ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#0F9F91]/30 bg-[#0F9F91]/8 px-3.5 py-2 text-xs font-semibold text-[#0F9F91]">
              <UserCheck className="h-4 w-4" />
              Assigned to {assignment.officerId} ({assignment.assignmentStatus})
            </span>
          ) : (
            <button
              type="button"
              disabled={assignMutation.isPending}
              onClick={() => assignMutation.mutate()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#101D33]/15 bg-white px-4 py-2 text-xs font-semibold text-[#101D33] hover:bg-[#F7F8F6]"
            >
              <UserCheck className="h-4 w-4 text-[#0F9F91]" />
              Assign to Me
            </button>
          )}
        </div>
      </div>

      {/* Two-Column Review Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Claim + Policy + Audit */}
        <div className="space-y-6 lg:col-span-5">
          {/* Incident & Financial Summary */}
          <div className="insure-card rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-[#101D33]">
              Incident & Claim Summary
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[#526174]">Incident Type</p>
                <p className="mt-0.5 font-semibold text-[#101D33]">
                  {formatEnumLabel(claim.incidentType)}
                </p>
              </div>
              <div>
                <p className="text-[#526174]">Incident Date</p>
                <p className="mt-0.5 font-semibold text-[#101D33]">
                  {formatDate(claim.incidentDate)}
                </p>
              </div>
              <div>
                <p className="text-[#526174]">Requested Amount</p>
                <p className="mt-0.5 text-base font-bold text-[#101D33] tabular-nums">
                  {formatINR(claim.requestedAmount)}
                </p>
              </div>
              <div>
                <p className="text-[#526174]">Approved Amount</p>
                <p className="mt-0.5 text-base font-bold text-[#16865B] tabular-nums">
                  {claim.approvedAmount !== null
                    ? formatINR(claim.approvedAmount)
                    : 'Not approved yet'}
                </p>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-[#F7F8F6] p-3.5 text-xs">
              <p className="font-semibold text-[#526174] uppercase">Incident Description</p>
              <p className="mt-1 leading-relaxed text-[#101D33]">
                {claim.incidentDescription}
              </p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-[#101D33]/8 p-2.5">
                <span className="text-[#526174]">Policy:</span>{' '}
                <StatusBadge status={claim.policyStatus} />
              </div>
              <div className="rounded-lg border border-[#101D33]/8 p-2.5">
                <span className="text-[#526174]">Docs:</span>{' '}
                <StatusBadge status={claim.documentStatus} />
              </div>
              <div className="rounded-lg border border-[#101D33]/8 p-2.5">
                <span className="text-[#526174]">Approval:</span>{' '}
                <StatusBadge status={claim.approvalStatus} />
              </div>
              <div className="rounded-lg border border-[#101D33]/8 p-2.5">
                <span className="text-[#526174]">Payment:</span>{' '}
                <StatusBadge status={claim.paymentStatus} />
              </div>
            </div>
          </div>

          {/* Policy & Vehicle Details */}
          <div className="insure-card rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Car className="h-5 w-5 text-[#0F9F91]" />
                <h2 className="font-display text-base font-bold text-[#101D33]">
                  Policy & Vehicle Record
                </h2>
              </div>
              <StatusBadge status={policy.status} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-[#526174]">Policy Number</p>
                <p className="font-mono font-bold text-[#101D33]">{policy.policyNumber}</p>
              </div>
              <div>
                <p className="text-[#526174]">Policy Type</p>
                <p className="font-semibold text-[#101D33]">
                  {formatEnumLabel(policy.policyType)}
                </p>
              </div>
              <div>
                <p className="text-[#526174]">Vehicle Model</p>
                <p className="font-semibold text-[#101D33]">{policy.vehicleModel}</p>
              </div>
              <div>
                <p className="text-[#526174]">Registration</p>
                <p className="font-mono font-semibold text-[#101D33]">
                  {policy.vehicleRegistrationNumber}
                </p>
              </div>
              <div>
                <p className="text-[#526174]">Coverage Window</p>
                <p className="font-medium text-[#101D33]">
                  {formatDate(policy.startDate)} → {formatDate(policy.expiryDate)}
                </p>
              </div>
              <div>
                <p className="text-[#526174]">Available Balance</p>
                <p className="font-bold text-[#16865B] tabular-nums">
                  {formatINR(policy.availableCoverageAmount)} / {formatINR(policy.coverageAmount)}
                </p>
              </div>
              {policy.restrictions && (
                <div className="col-span-2 rounded-lg border border-[#D69A36]/30 bg-[#D69A36]/10 px-3 py-2 text-[#7A500D]">
                  Policy Restriction: <strong className="font-mono">{policy.restrictions}</strong>
                </div>
              )}
            </div>
          </div>

          {/* Review Decision History */}
          <div className="insure-card rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-[#101D33]">
              Officer Decision History ({reviewHistory.length})
            </h2>
            <div className="mt-4 space-y-2.5">
              {reviewHistory.length === 0 ? (
                <p className="text-xs text-[#526174]">No review decisions recorded yet.</p>
              ) : (
                reviewHistory.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#101D33]/8 bg-[#F7F8F6] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#101D33]">
                        {formatEnumLabel(item.stage)}
                      </span>
                      <StatusBadge status={item.decision} />
                    </div>
                    {item.remarks && (
                      <p className="mt-1.5 text-[#526174]">{item.remarks}</p>
                    )}
                    <p className="mt-1.5 font-mono text-[10px] text-[#526174]">
                      Officer {item.officerId} • {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Documents + Verification Actions + Payment */}
        <div className="space-y-6 lg:col-span-7">
          {/* Uploaded S3 Documents */}
          <div className="insure-card rounded-2xl p-6">
            <div className="mb-3 flex items-center gap-2">
              <FileSearch className="h-5 w-5 text-[#0F9F91]" />
              <h2 className="font-display text-base font-bold text-[#101D33]">
                Uploaded Evidence (Amazon S3)
              </h2>
            </div>
            <DocumentManager
              claimIdOrNumber={claim.claimNumber}
              overallStatus={claim.overallStatus}
              readOnly
            />
          </div>

          {/* Stage 1: Policy Verification Action */}
          <div className="insure-card rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#0F9F91]" />
                <h3 className="font-display text-base font-bold text-[#101D33]">
                  1. Policy Verification Decision
                </h3>
              </div>
              <StatusBadge status={claim.policyStatus} />
            </div>

            {claim.policyStatus === 'PENDING' && !isClosed ? (
              <div className="mt-4 space-y-3">
                <textarea
                  rows={2}
                  value={policyRemarks}
                  onChange={(e) => setPolicyRemarks(e.target.value)}
                  placeholder="Enter policy verification remarks (mandatory for rejection)..."
                  className="w-full rounded-xl border border-[#101D33]/15 px-3.5 py-2 text-sm text-[#101D33] focus:border-[#0F9F91] focus:outline-none"
                />
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleOpenPolicyDecision('VERIFIED')}
                    className="rounded-xl bg-[#16865B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#136f4b]"
                  >
                    Mark Policy VERIFIED
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenPolicyDecision('REJECTED')}
                    className="rounded-xl bg-[#D94F55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c34147]"
                  >
                    Reject Policy
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#526174]">
                Remarks: {claim.policyRemarks || 'Completed'}
              </p>
            )}
          </div>

          {/* Stage 2: Document Verification Action */}
          <div className="insure-card rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-[#0F9F91]" />
                <h3 className="font-display text-base font-bold text-[#101D33]">
                  2. Document Verification Decision
                </h3>
              </div>
              <StatusBadge status={claim.documentStatus} />
            </div>

            {claim.documentStatus !== 'VERIFIED' && !isClosed ? (
              <div className="mt-4 space-y-3">
                <textarea
                  rows={2}
                  value={documentRemarks}
                  onChange={(e) => setDocumentRemarks(e.target.value)}
                  placeholder="Remarks for customer (mandatory when requesting additional documents or rejecting)..."
                  className="w-full rounded-xl border border-[#101D33]/15 px-3.5 py-2 text-sm text-[#101D33] focus:border-[#0F9F91] focus:outline-none"
                />
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleOpenDocDecision('VERIFIED')}
                    className="rounded-xl bg-[#16865B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#136f4b]"
                  >
                    Mark Documents VERIFIED
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenDocDecision('MORE_DOCUMENTS_REQUIRED')}
                    className="rounded-xl bg-[#D69A36] px-4 py-2 text-xs font-semibold text-white hover:bg-[#bc8529]"
                  >
                    Request Additional Documents
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenDocDecision('REJECTED')}
                    className="rounded-xl bg-[#D94F55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c34147]"
                  >
                    Reject Documents
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#526174]">
                Remarks: {claim.documentRemarks || 'All documents verified'}
              </p>
            )}
          </div>

          {/* Stage 3: Final Approval / Rejection */}
          <div className="insure-card rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[#0F9F91]" />
                <h3 className="font-display text-base font-bold text-[#101D33]">
                  3. Final Approval Decision
                </h3>
              </div>
              <StatusBadge status={claim.approvalStatus} />
            </div>

            {claim.approvalStatus !== 'APPROVED' && claim.approvalStatus !== 'REJECTED' ? (
              <div className="mt-4 space-y-3">
                {!canApprove && (
                  <p className="rounded-xl bg-[#F7F8F6] px-3.5 py-2.5 text-xs text-[#526174]">
                    Both Policy Verification and Document Verification must be <strong>VERIFIED</strong> before approving a payout amount. Rejection remains available with remarks.
                  </p>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#101D33]">
                      Approved Amount (INR)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={approvedAmount}
                      onChange={(e) => setApprovedAmountInput(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3.5 py-2 text-sm font-semibold text-[#101D33] tabular-nums focus:border-[#0F9F91] focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-[#526174]">
                      Requested: {formatINR(claim.requestedAmount)} • Policy Avail:{' '}
                      {formatINR(policy.availableCoverageAmount)}
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#101D33]">
                      Approval / Rejection Remarks
                    </label>
                    <input
                      type="text"
                      value={approvalRemarks}
                      onChange={(e) => setApprovalRemarks(e.target.value)}
                      placeholder="Final review justification..."
                      className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3.5 py-2 text-sm text-[#101D33] focus:border-[#0F9F91] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={!canApprove}
                    onClick={() => handleOpenApprovalDecision('APPROVED')}
                    className="rounded-xl bg-[#0F9F91] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0c877b] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Approve & Initiate Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenApprovalDecision('REJECTED')}
                    className="rounded-xl bg-[#D94F55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#c34147]"
                  >
                    Reject Claim
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-2 text-xs text-[#526174]">
                <p>
                  Decision: <strong>{claim.approvalStatus}</strong>{' '}
                  {claim.approvedAmount !== null && `(${formatINR(claim.approvedAmount)})`}
                </p>
                {claim.approvalRemarks && <p>Remarks: {claim.approvalRemarks}</p>}
              </div>
            )}
          </div>

          {/* Stage 4: Simulated Payment Initiation / Processing Link */}
          {claim.approvalStatus === 'APPROVED' && (
            <div className="insure-card rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-[#0F9F91]" />
                  <h3 className="font-display text-base font-bold text-[#101D33]">
                    4. Simulated Payment Status
                  </h3>
                </div>
                <StatusBadge status={paymentQuery.data?.paymentStatus || claim.paymentStatus} />
              </div>

              {hasPendingPaymentInit && !paymentQuery.data && (
                <div className="mt-3 flex flex-col justify-between gap-3 rounded-xl border border-[#D69A36]/35 bg-[#D69A36]/10 p-4 sm:flex-row sm:items-center">
                  <p className="text-xs text-[#7A500D]">
                    Approval succeeded while Payment Service was temporarily unavailable. Retry initiation safely (idempotent).
                  </p>
                  <button
                    type="button"
                    disabled={retryInitMutation.isPending}
                    onClick={() => retryInitMutation.mutate()}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#101D33] px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry Payment Initiation
                  </button>
                </div>
              )}

              {paymentQuery.data && (
                <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl bg-[#F7F8F6] p-4 sm:flex-row sm:items-center">
                  <div className="space-y-1 text-xs">
                    <p>
                      Reference:{' '}
                      <strong className="font-mono text-[#101D33]">
                        {paymentQuery.data.paymentReference}
                      </strong>
                    </p>
                    <p>
                      Amount:{' '}
                      <strong className="text-[#16865B]">
                        {formatINR(paymentQuery.data.approvedAmount)}
                      </strong>{' '}
                      • Attempts: {paymentQuery.data.attempts?.length ?? 0}
                    </p>
                  </div>
                  <Link
                    to={`/officer/payments?claim=${encodeURIComponent(claim.claimNumber)}`}
                    className="rounded-xl bg-[#101D33] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172A46]"
                  >
                    Manage Simulated Payout →
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Dialog for all Officer Actions */}
      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.kind === 'POLICY'
            ? `Confirm Policy ${pendingAction.decision}`
            : pendingAction?.kind === 'DOCUMENT'
              ? `Confirm Document ${formatEnumLabel(pendingAction.decision)}`
              : `Confirm Claim ${pendingAction?.decision}`
        }
        description={
          pendingAction?.decision === 'APPROVED'
            ? `This reserves ${formatINR(Number(approvedAmount))} against policy ${policy.policyNumber} and creates a simulated payment record.`
            : 'This review decision will be persisted in Review Service and update the customer-facing claim status.'
        }
        tone={pendingAction?.decision === 'REJECTED' ? 'danger' : 'primary'}
        confirmLabel="Confirm Decision"
        isPending={decisionMutation.isPending}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => pendingAction && decisionMutation.mutate(pendingAction)}
      />
    </div>
  );
}
