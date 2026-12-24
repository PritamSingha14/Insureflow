import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { z } from 'zod';
import { policyApi } from '../../api/policyApi';
import { claimApi } from '../../api/claimApi';
import { extractApiError } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { createClaimSchema } from '../../schemas/validation';
import type {
  ClaimResponse,
  IncidentType,
  PolicyEligibilityResponse,
} from '../../types/api';
import { DocumentManager } from '../../components/DocumentManager';
import { StatusBadge } from '../../components/StatusBadge';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { formatDate, formatEnumLabel, formatINR } from '../../utils/format';

type ClaimFormValues = z.infer<typeof createClaimSchema>;

const INCIDENT_TYPES: { value: IncidentType; label: string }[] = [
  { value: 'ACCIDENT', label: 'Road Accident / Collision' },
  { value: 'THEFT', label: 'Vehicle Theft' },
  { value: 'FIRE', label: 'Fire Damage' },
  { value: 'NATURAL_CALAMITY', label: 'Flood / Natural Calamity' },
  { value: 'THIRD_PARTY_DAMAGE', label: 'Third-Party Property/Injury' },
];

export function SubmitClaimPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [eligibility, setEligibility] =
    useState<PolicyEligibilityResponse | null>(null);
  const [checkingEligibility, setCheckingEligibility] = useState(false);
  const [eligibilityError, setEligibilityError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submittingClaim, setSubmittingClaim] = useState(false);
  const [createdClaim, setCreatedClaim] = useState<ClaimResponse | null>(null);
  const [submittingDraft, setSubmittingDraft] = useState(false);

  const policiesQuery = useQuery({
    queryKey: ['customer-policies', user?.id],
    queryFn: () => policyApi.getCustomerPolicies(user!.id, 0, 50),
    enabled: Boolean(user?.id),
  });

  const form = useForm<ClaimFormValues>({
    resolver: zodResolver(createClaimSchema),
    defaultValues: {
      policyId: searchParams.get('policyId') || '',
      incidentDate: new Date().toISOString().slice(0, 10),
      incidentType: 'ACCIDENT',
      incidentDescription: '',
      requestedAmount: 50000,
      draft: false,
    },
  });

  const selectedPolicyId = form.watch('policyId');
  const formValues = form.watch();
  const policies = policiesQuery.data?.content || [];
  const selectedPolicy = policies.find(
    (p) => p.id === selectedPolicyId || p.policyNumber === selectedPolicyId,
  );

  const runEligibilityCheck = async () => {
    const valid = await form.trigger([
      'policyId',
      'incidentDate',
      'incidentType',
      'incidentDescription',
      'requestedAmount',
    ]);
    if (!valid) return;

    setCheckingEligibility(true);
    setEligibilityError(null);
    setEligibility(null);
    try {
      const resp = await policyApi.checkEligibility({
        policyId: formValues.policyId.trim(),
        incidentDate: formValues.incidentDate,
        incidentType: formValues.incidentType,
        requestedAmount: Number(formValues.requestedAmount),
      });
      setEligibility(resp);
      setStep(3);
    } catch (err) {
      setEligibilityError(extractApiError(err).message);
    } finally {
      setCheckingEligibility(false);
    }
  };

  const handleCreateClaim = async () => {
    setSubmittingClaim(true);
    try {
      const resp = await claimApi.createClaim({
        policyId: formValues.policyId.trim(),
        incidentDate: formValues.incidentDate,
        incidentType: formValues.incidentType,
        incidentDescription: formValues.incidentDescription.trim(),
        requestedAmount: Number(formValues.requestedAmount),
        draft: Boolean(formValues.draft),
      });
      setCreatedClaim(resp);
      setConfirmOpen(false);
      setStep(4);
      queryClient.invalidateQueries({ queryKey: ['customer-claims'] });
      showToast({
        variant: 'success',
        title: `Claim ${resp.claimNumber} created`,
        description:
          resp.overallStatus === 'DRAFT'
            ? 'Saved as draft. Upload your evidence and click Submit Draft when ready.'
            : 'Now upload your accident photos and supporting documents.',
      });
    } catch (err) {
      setConfirmOpen(false);
      showToast({
        variant: 'error',
        title: 'Claim submission failed',
        description: extractApiError(err).message,
      });
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleFinalizeDraft = async () => {
    if (!createdClaim) return;
    setSubmittingDraft(true);
    try {
      const updated = await claimApi.submitDraft(createdClaim.claimNumber);
      setCreatedClaim(updated);
      queryClient.invalidateQueries({ queryKey: ['customer-claims'] });
      showToast({
        variant: 'success',
        title: 'Draft claim submitted',
        description: `${updated.claimNumber} is now in the review officer queue.`,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Unable to submit draft',
        description: extractApiError(err).message,
      });
    } finally {
      setSubmittingDraft(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#101D33]">
          Submit Insurance Claim
        </h1>
        <p className="mt-1 text-sm text-[#526174]">
          Guided filing connected directly to Policy Service, Claim Service, and Amazon S3 Document Storage.
        </p>
      </div>

      {/* Stepper Header */}
      <div className="insure-card grid grid-cols-4 gap-2 rounded-2xl p-3">
        {[
          { num: 1, label: 'Select Policy' },
          { num: 2, label: 'Incident Details' },
          { num: 3, label: 'Review & Submit' },
          { num: 4, label: 'Upload Documents' },
        ].map((item) => {
          const active = step === item.num;
          const completed = step > item.num;
          return (
            <div
              key={item.num}
              className={`rounded-xl px-3 py-2.5 text-center transition ${
                active
                  ? 'bg-[#101D33] text-white'
                  : completed
                    ? 'bg-[#16865B]/10 text-[#16865B]'
                    : 'bg-[#F7F8F6] text-[#526174]'
              }`}
            >
              <p className="font-mono text-[10px] font-bold">STEP 0{item.num}</p>
              <p className="mt-0.5 truncate text-xs font-semibold">{item.label}</p>
            </div>
          );
        })}
      </div>

      {/* Step 1: Select Policy */}
      {step === 1 && (
        <div className="insure-card space-y-5 rounded-2xl p-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#101D33]">
              Step 1: Choose Covered Vehicle Policy
            </h2>
            <p className="mt-1 text-xs text-[#526174]">
              Select one of your registered policies below or enter a policy ID manually.
            </p>
          </div>

          {policies.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {policies.map((p) => {
                const isSelected =
                  selectedPolicyId === p.id || selectedPolicyId === p.policyNumber;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => form.setValue('policyId', p.id)}
                    className={`rounded-xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-[#0F9F91] bg-[#0F9F91]/6 ring-2 ring-[#0F9F91]/25'
                        : 'border-[#101D33]/12 bg-white hover:border-[#0F9F91]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#0F9F91]">
                        {p.policyNumber}
                      </span>
                      <StatusBadge status={p.status} />
                    </div>
                    <p className="mt-1.5 font-display text-sm font-bold text-[#101D33]">
                      {p.vehicleModel} ({p.vehicleRegistrationNumber})
                    </p>
                    <p className="mt-1 text-xs text-[#526174]">
                      Available: <strong className="text-[#101D33]">{formatINR(p.availableCoverageAmount)}</strong> •{' '}
                      Valid until {formatDate(p.expiryDate)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#101D33]">
              Policy ID / Policy Number
            </label>
            <input
              type="text"
              placeholder="e.g. POL1001"
              {...form.register('policyId')}
              className="mt-1.5 w-full rounded-xl border border-[#101D33]/15 bg-white px-3.5 py-2.5 font-mono text-sm text-[#101D33] focus:border-[#0F9F91] focus:outline-none"
            />
            {form.formState.errors.policyId && (
              <p className="mt-1 text-xs text-[#D94F55]">
                {form.formState.errors.policyId.message}
              </p>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={async () => {
                const ok = await form.trigger('policyId');
                if (ok) setStep(2);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F9F91] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0c877b]"
            >
              Continue to Incident Details
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Incident Details */}
      {step === 2 && (
        <div className="insure-card space-y-5 rounded-2xl p-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#101D33]">
              Step 2: Incident Details & Requested Amount
            </h2>
            <p className="mt-1 text-xs text-[#526174]">
              Policy selected: <span className="font-mono font-bold">{selectedPolicyId}</span>
            </p>
          </div>

          {eligibilityError && (
            <div className="rounded-xl border border-[#D94F55]/30 bg-[#D94F55]/8 px-4 py-3 text-sm text-[#D94F55]">
              {eligibilityError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#101D33]">
                Incident Date
              </label>
              <input
                type="date"
                {...form.register('incidentDate')}
                className="mt-1.5 w-full rounded-xl border border-[#101D33]/15 bg-white px-3.5 py-2.5 text-sm text-[#101D33] focus:border-[#0F9F91] focus:outline-none"
              />
              {form.formState.errors.incidentDate && (
                <p className="mt-1 text-xs text-[#D94F55]">
                  {form.formState.errors.incidentDate.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101D33]">
                Incident Type
              </label>
              <select
                {...form.register('incidentType')}
                className="mt-1.5 w-full rounded-xl border border-[#101D33]/15 bg-white px-3.5 py-2.5 text-sm text-[#101D33] focus:border-[#0F9F91] focus:outline-none"
              >
                {INCIDENT_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101D33]">
              Requested Claim Amount (INR)
            </label>
            <input
              type="number"
              min={1}
              step="1"
              {...form.register('requestedAmount', { valueAsNumber: true })}
              className="mt-1.5 w-full rounded-xl border border-[#101D33]/15 bg-white px-3.5 py-2.5 text-sm text-[#101D33] tabular-nums focus:border-[#0F9F91] focus:outline-none"
            />
            {selectedPolicy && (
              <p className="mt-1 text-xs text-[#526174]">
                Policy available balance: {formatINR(selectedPolicy.availableCoverageAmount)}
              </p>
            )}
            {form.formState.errors.requestedAmount && (
              <p className="mt-1 text-xs text-[#D94F55]">
                {form.formState.errors.requestedAmount.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101D33]">
              Incident Description (5–1000 chars)
            </label>
            <textarea
              rows={4}
              placeholder="Describe how, when, and where the damage occurred..."
              {...form.register('incidentDescription')}
              className="mt-1.5 w-full rounded-xl border border-[#101D33]/15 bg-white px-3.5 py-2.5 text-sm text-[#101D33] focus:border-[#0F9F91] focus:outline-none"
            />
            {form.formState.errors.incidentDescription && (
              <p className="mt-1 text-xs text-[#D94F55]">
                {form.formState.errors.incidentDescription.message}
              </p>
            )}
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-[#101D33]/10 bg-[#F7F8F6] px-4 py-3 text-xs font-medium text-[#101D33]">
            <input
              type="checkbox"
              {...form.register('draft')}
              className="h-4 w-4 rounded border-[#101D33]/30 text-[#0F9F91]"
            />
            Save initially as DRAFT so I can attach S3 documents before formal review submission
          </label>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#101D33]/15 px-4 py-2.5 text-sm font-semibold text-[#101D33] hover:bg-[#F7F8F6]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button
              type="button"
              disabled={checkingEligibility}
              onClick={runEligibilityCheck}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F9F91] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0c877b] disabled:opacity-60"
            >
              {checkingEligibility ? 'Checking Eligibility...' : 'Check Eligibility & Review'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Eligibility & Final Confirmation */}
      {step === 3 && (
        <div className="insure-card space-y-5 rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-[#101D33]">
            Step 3: Review & Preliminary Policy Eligibility
          </h2>

          {eligibility && (
            <div
              className={`flex items-start gap-3 rounded-xl border p-4 ${
                eligibility.eligible
                  ? 'border-[#16865B]/30 bg-[#16865B]/8'
                  : 'border-[#D94F55]/30 bg-[#D94F55]/8'
              }`}
            >
              {eligibility.eligible ? (
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#16865B]" />
              ) : (
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#D94F55]" />
              )}
              <div className="text-sm">
                <p className="font-bold text-[#101D33]">
                  {eligibility.eligible
                    ? 'Policy Passed Preliminary Eligibility Check'
                    : `Ineligible: ${eligibility.reasonCode}`}
                </p>
                <p className="mt-0.5 text-[#526174]">{eligibility.message}</p>
                <p className="mt-1 font-mono text-xs text-[#101D33]">
                  Available Coverage: {formatINR(eligibility.availableCoverage)} /{' '}
                  {formatINR(eligibility.totalCoverage)}
                </p>
              </div>
            </div>
          )}

          <div className="grid gap-4 rounded-xl border border-[#101D33]/10 bg-[#F7F8F6] p-5 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-[#526174]">Policy ID</p>
              <p className="font-mono font-bold text-[#101D33]">{formValues.policyId}</p>
            </div>
            <div>
              <p className="text-xs text-[#526174]">Incident Type</p>
              <p className="font-semibold text-[#101D33]">
                {formatEnumLabel(formValues.incidentType)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#526174]">Incident Date</p>
              <p className="font-semibold text-[#101D33]">
                {formatDate(formValues.incidentDate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#526174]">Requested Amount</p>
              <p className="font-bold text-[#101D33] tabular-nums">
                {formatINR(Number(formValues.requestedAmount))}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-[#526174]">Description</p>
              <p className="mt-0.5 text-[#101D33]">{formValues.incidentDescription}</p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#101D33]/15 px-4 py-2.5 text-sm font-semibold text-[#101D33] hover:bg-[#F7F8F6]"
            >
              <ArrowLeft className="h-4 w-4" />
              Edit Details
            </button>
            <button
              type="button"
              disabled={eligibility ? !eligibility.eligible : false}
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F9F91] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0c877b] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {formValues.draft ? 'Save Claim Draft' : 'Submit Claim'}
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Claim Created -> Upload Supporting Evidence to S3 */}
      {step === 4 && createdClaim && (
        <div className="space-y-6">
          <div className="insure-card rounded-2xl border-l-4 border-l-[#16865B] p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-bold tracking-wider text-[#16865B] uppercase">
                  Claim Registered Successfully
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#101D33]">
                  {createdClaim.claimNumber}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={createdClaim.overallStatus} />
                  <span className="text-xs text-[#526174]">
                    Policy Stage: {createdClaim.policyStatus} • Document Stage:{' '}
                    {createdClaim.documentStatus}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {createdClaim.overallStatus === 'DRAFT' && (
                  <button
                    type="button"
                    disabled={submittingDraft}
                    onClick={handleFinalizeDraft}
                    className="rounded-xl bg-[#0F9F91] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0c877b] disabled:opacity-60"
                  >
                    {submittingDraft ? 'Submitting...' : 'Submit Draft Now'}
                  </button>
                )}
                <Link
                  to={`/customer/tracking?claim=${encodeURIComponent(createdClaim.claimNumber)}`}
                  className="rounded-xl bg-[#101D33] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#172A46]"
                >
                  Open Claim Tracker
                </Link>
              </div>
            </div>
          </div>

          <div className="insure-card rounded-2xl p-6">
            <h3 className="font-display text-base font-bold text-[#101D33]">
              Upload Supporting Documents (Stored in Private Amazon S3)
            </h3>
            <p className="mt-1 mb-4 text-xs text-[#526174]">
              Attach accident photos, repair estimates, driving license, or FIR PDFs directly to claim{' '}
              <span className="font-mono font-bold">{createdClaim.claimNumber}</span>.
            </p>
            <DocumentManager
              claimIdOrNumber={createdClaim.claimNumber}
              overallStatus={createdClaim.overallStatus}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={formValues.draft ? 'Save claim as Draft?' : 'Submit claim for review?'}
        description={`Policy ${formValues.policyId} will be recorded with a requested amount of ${formatINR(Number(formValues.requestedAmount))}.`}
        confirmLabel={formValues.draft ? 'Save Draft' : 'Confirm & Submit'}
        isPending={submittingClaim}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleCreateClaim}
      />
    </div>
  );
}
