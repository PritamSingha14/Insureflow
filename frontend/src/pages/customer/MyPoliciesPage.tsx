import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Calendar, Car, FilePlus2, Search, Shield } from 'lucide-react';
import { policyApi } from '../../api/policyApi';
import { extractApiError } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { StatCardsSkeleton } from '../../components/LoadingSkeleton';
import { EmptyState, ErrorBanner } from '../../components/StateFeedback';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDate, formatEnumLabel, formatINR } from '../../utils/format';

export function MyPoliciesPage() {
  const { user } = useAuth();
  const [lookupId, setLookupId] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupSuccess, setLookupSuccess] = useState<string | null>(null);

  const policiesQuery = useQuery({
    queryKey: ['customer-policies', user?.id],
    queryFn: () => policyApi.getCustomerPolicies(user!.id, 0, 50),
    enabled: Boolean(user?.id),
  });

  const policies = policiesQuery.data?.content || [];

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = lookupId.trim();
    if (!trimmed) return;
    setLookupError(null);
    setLookupSuccess(null);
    try {
      const p = await policyApi.getPolicy(trimmed);
      setLookupSuccess(
        `Verified ownership for ${p.policyNumber} (${p.vehicleModel} — Available ${formatINR(p.availableCoverageAmount)}).`,
      );
    } catch (err) {
      setLookupError(extractApiError(err).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#101D33]">
            My Insurance Policies
          </h1>
          <p className="mt-1 text-sm text-[#526174]">
            Vehicle coverage plans preloaded and maintained by InsureFlow Policy Service.
          </p>
        </div>
        <Link
          to="/customer/submit-claim"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F9F91] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0c877b]"
        >
          <FilePlus2 className="h-4 w-4" />
          Submit Claim
        </Link>
      </div>

      {/* Policy Direct Lookup (enforces backend ownership rules) */}
      <form
        onSubmit={handleLookup}
        className="insure-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#526174]" />
          <input
            type="text"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            placeholder="Check policy ID ownership & details (e.g. POL1001)"
            className="w-full rounded-xl border border-[#101D33]/15 bg-[#F7F8F6] py-2.5 pr-4 pl-10 text-sm text-[#101D33] focus:border-[#0F9F91] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-[#101D33] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#172A46]"
        >
          Verify Policy
        </button>
      </form>

      {lookupError && <ErrorBanner title="Policy Access Denied / Not Found" message={lookupError} />}
      {lookupSuccess && (
        <div className="rounded-xl border border-[#16865B]/30 bg-[#16865B]/8 px-4 py-3 text-sm font-medium text-[#16865B]">
          {lookupSuccess}
        </div>
      )}

      {policiesQuery.isLoading ? (
        <StatCardsSkeleton count={2} />
      ) : policiesQuery.isError ? (
        <ErrorBanner
          message={extractApiError(policiesQuery.error).message}
          onRetry={() => policiesQuery.refetch()}
        />
      ) : policies.length === 0 ? (
        <EmptyState
          icon={<Shield className="h-6 w-6" />}
          title="No vehicle policies registered"
          description="Policies are provisioned by an InsureFlow administrator. Contact support if your vehicle policy does not appear."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {policies.map((policy) => {
            const pctUsed =
              policy.coverageAmount > 0
                ? Math.min(
                    100,
                    Math.round((policy.usedCoverageAmount / policy.coverageAmount) * 100),
                  )
                : 0;

            return (
              <div
                key={policy.id}
                className="insure-card flex flex-col justify-between rounded-2xl p-6 transition hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs font-bold tracking-wider text-[#0F9F91]">
                        {policy.policyNumber}
                      </span>
                      <h2 className="mt-1 font-display text-lg font-bold text-[#101D33]">
                        {policy.vehicleModel}
                      </h2>
                    </div>
                    <StatusBadge status={policy.status} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F7F8F6] p-3.5 text-xs">
                    <div className="flex items-center gap-2 text-[#526174]">
                      <Car className="h-4 w-4 shrink-0 text-[#172A46]" />
                      <div>
                        <p className="text-[10px] uppercase">Registration</p>
                        <p className="font-mono font-semibold text-[#101D33]">
                          {policy.vehicleRegistrationNumber}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-[#526174]">
                      <Shield className="h-4 w-4 shrink-0 text-[#172A46]" />
                      <div>
                        <p className="text-[10px] uppercase">Coverage Plan</p>
                        <p className="font-semibold text-[#101D33]">
                          {formatEnumLabel(policy.policyType)}
                        </p>
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center gap-2 text-[#526174]">
                      <Calendar className="h-4 w-4 shrink-0 text-[#172A46]" />
                      <span>
                        Valid: <strong className="text-[#101D33]">{formatDate(policy.startDate)}</strong> to{' '}
                        <strong className="text-[#101D33]">{formatDate(policy.expiryDate)}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Coverage Progress */}
                  <div className="mt-5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#526174]">Available Coverage</span>
                      <span className="font-bold text-[#16865B] tabular-nums">
                        {formatINR(policy.availableCoverageAmount)} of{' '}
                        {formatINR(policy.coverageAmount)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#101D33]/10">
                      <div
                        className="h-full rounded-full bg-[#0F9F91]"
                        style={{ width: `${100 - pctUsed}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-[#526174]">
                      <span>Used: {formatINR(policy.usedCoverageAmount)}</span>
                      {policy.restrictions && (
                        <span className="font-mono text-[#D69A36]">
                          Restriction: {policy.restrictions}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#101D33]/8 pt-4">
                  <span className="text-xs text-[#526174]">
                    {policy.status === 'ACTIVE'
                      ? 'Eligible for digital claim filing'
                      : 'Inactive policies cannot accept new claims'}
                  </span>
                  {policy.status === 'ACTIVE' && (
                    <Link
                      to={`/customer/submit-claim?policyId=${encodeURIComponent(policy.id)}`}
                      className="rounded-lg bg-[#101D33] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#172A46]"
                    >
                      File Claim
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
