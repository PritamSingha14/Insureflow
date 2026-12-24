import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Shield,
  Wallet,
} from 'lucide-react';
import { claimApi } from '../../api/claimApi';
import { policyApi } from '../../api/policyApi';
import { extractApiError } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { StatCardsSkeleton, TableSkeleton } from '../../components/LoadingSkeleton';
import { EmptyState, ErrorBanner, StatCard } from '../../components/StateFeedback';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDate, formatEnumLabel, formatINR } from '../../utils/format';

export function CustomerOverviewPage() {
  const { user } = useAuth();

  const policiesQuery = useQuery({
    queryKey: ['customer-policies', user?.id],
    queryFn: () => policyApi.getCustomerPolicies(user!.id),
    enabled: Boolean(user?.id),
  });

  const claimsQuery = useQuery({
    queryKey: ['customer-claims', user?.id],
    queryFn: () => claimApi.getCustomerClaims(user!.id, 0, 50),
    enabled: Boolean(user?.id),
  });

  const policies = policiesQuery.data?.content || [];
  const claims = claimsQuery.data?.content || [];

  const awaitingReviewCount = claims.filter((c) =>
    ['SUBMITTED', 'IN_REVIEW', 'MORE_INFO_REQUIRED'].includes(c.overallStatus),
  ).length;

  const approvedCount = claims.filter((c) =>
    ['APPROVED', 'PAYMENT_PENDING', 'SETTLED'].includes(c.overallStatus),
  ).length;

  const settledCount = claims.filter((c) => c.overallStatus === 'SETTLED').length;

  const isLoading = policiesQuery.isLoading || claimsQuery.isLoading;
  const errorObj = policiesQuery.error || claimsQuery.error;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#101D33] p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-xs font-semibold tracking-wider text-[#C6A66B] uppercase">
            Policyholder Overview
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold">
            Welcome, {user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-white/75">
            {user?.email} • Customer ID:{' '}
            <span className="font-mono font-semibold text-white">{user?.id}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/customer/policies"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-[#172A46] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10"
          >
            <Shield className="h-4 w-4 text-[#0F9F91]" />
            View Policies
          </Link>
          <Link
            to="/customer/submit-claim"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F9F91] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#16866F]"
          >
            <FilePlus2 className="h-4 w-4" />
            Submit New Claim
          </Link>
        </div>
      </div>

      {errorObj && (
        <ErrorBanner
          message={extractApiError(errorObj).message}
          onRetry={() => {
            policiesQuery.refetch();
            claimsQuery.refetch();
          }}
        />
      )}

      {isLoading ? (
        <StatCardsSkeleton count={5} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            label="Total Policies"
            value={policiesQuery.data?.totalElements ?? policies.length}
            hint="Registered to your account"
            icon={<Shield className="h-5 w-5" />}
            accent="navy"
          />
          <StatCard
            label="Total Claims"
            value={claimsQuery.data?.totalElements ?? claims.length}
            hint="All submitted & draft claims"
            icon={<FileText className="h-5 w-5" />}
            accent="teal"
          />
          <StatCard
            label="Awaiting Review"
            value={awaitingReviewCount}
            hint="Submitted, in review, or action needed"
            icon={<Clock className="h-5 w-5" />}
            accent="warning"
          />
          <StatCard
            label="Approved Claims"
            value={approvedCount}
            hint="Sanctioned for payout"
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="success"
          />
          <StatCard
            label="Settled Claims"
            value={settledCount}
            hint="Simulated payout completed"
            icon={<Wallet className="h-5 w-5" />}
            accent="gold"
          />
        </div>
      )}

      {/* Recent Claim Activity */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#101D33]">
              Recent Claim Activity
            </h2>
            <p className="text-xs text-[#526174]">
              Live records returned by Claim Service
            </p>
          </div>
          <Link
            to="/customer/claims"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F9F91] hover:underline"
          >
            View All Claims
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {claimsQuery.isLoading ? (
          <TableSkeleton rows={4} />
        ) : claims.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No claims filed yet"
            description="When an incident occurs, submit a claim against any active vehicle policy to begin tracking."
            action={
              <Link
                to="/customer/submit-claim"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F9F91] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0c877b]"
              >
                Submit a Claim
              </Link>
            }
          />
        ) : (
          <div className="insure-card overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#101D33]/8 bg-[#F7F8F6] text-xs font-semibold text-[#526174] uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Claim #</th>
                    <th className="px-5 py-3.5">Policy</th>
                    <th className="px-5 py-3.5">Incident</th>
                    <th className="px-5 py-3.5">Requested</th>
                    <th className="px-5 py-3.5">Approved</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Track</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#101D33]/6">
                  {claims.slice(0, 6).map((claim) => (
                    <tr key={claim.id} className="transition hover:bg-[#F7F8F6]/60">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#101D33]">
                        {claim.claimNumber}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#526174]">
                        {claim.policyId}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#101D33]">
                          {formatEnumLabel(claim.incidentType)}
                        </p>
                        <p className="text-xs text-[#526174]">
                          {formatDate(claim.incidentDate)}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#101D33] tabular-nums">
                        {formatINR(claim.requestedAmount)}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#16865B] tabular-nums">
                        {claim.approvedAmount !== null
                          ? formatINR(claim.approvedAmount)
                          : '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={claim.overallStatus} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/customer/tracking?claim=${encodeURIComponent(claim.claimNumber)}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#0F9F91]/30 bg-[#0F9F91]/8 px-3 py-1.5 text-xs font-semibold text-[#0F9F91] hover:bg-[#0F9F91]/15"
                        >
                          Track
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
