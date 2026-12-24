import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Database,
  FileSearch,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { reviewApi } from '../../api/reviewApi';
import { extractApiError } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { StatCardsSkeleton, TableSkeleton } from '../../components/LoadingSkeleton';
import { ErrorBanner, StatCard } from '../../components/StateFeedback';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDate, formatEnumLabel, formatINR } from '../../utils/format';

export function OfficerDashboardPage() {
  const { user } = useAuth();

  const dashboardQuery = useQuery({
    queryKey: ['officer-dashboard'],
    queryFn: reviewApi.getDashboard,
  });

  const pendingQuery = useQuery({
    queryKey: ['officer-pending', 0],
    queryFn: () => reviewApi.getPendingClaims(0, 10),
  });

  const assignmentsQuery = useQuery({
    queryKey: ['officer-assignments'],
    queryFn: reviewApi.getMyAssignments,
  });

  const dash = dashboardQuery.data;
  const pending = pendingQuery.data?.content || [];
  const assignments = assignmentsQuery.data || [];

  const stageChartData = dash
    ? [
        { name: 'Policy Pending', count: dash.policyPendingCount, fill: '#172A46' },
        { name: 'Docs Pending', count: dash.documentPendingCount, fill: '#0F9F91' },
        { name: 'Approval Pending', count: dash.approvalPendingCount, fill: '#C6A66B' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#101D33] p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-xs font-semibold tracking-wider text-[#C6A66B] uppercase">
            Review Officer Workspace
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold">
            Claims Operations Dashboard
          </h1>
          <p className="mt-1 text-sm text-white/75">
            {user?.fullName}
            {user?.officerProfile &&
              ` • ${user.officerProfile.employeeCode} (${user.officerProfile.department})`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {dash && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                dash.servedFromCache
                  ? 'bg-[#0F9F91]/25 text-[#5EEAD4]'
                  : 'bg-white/10 text-white/80'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              {dash.servedFromCache ? 'Redis Cache Hit' : 'Live Computed Summary'}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              dashboardQuery.refetch();
              pendingQuery.refetch();
              assignmentsQuery.refetch();
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-[#172A46] px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {dashboardQuery.isError && (
        <ErrorBanner
          message={extractApiError(dashboardQuery.error).message}
          onRetry={() => dashboardQuery.refetch()}
        />
      )}

      {dashboardQuery.isLoading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        dash && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Active Pending Queue"
              value={dash.pendingClaimsCount}
              hint="Submitted, in review, or awaiting docs"
              icon={<ClipboardList className="h-5 w-5" />}
              accent="navy"
            />
            <StatCard
              label="Policy Verification"
              value={dash.policyPendingCount}
              hint="Claims awaiting Stage 1 policy review"
              icon={<ShieldCheck className="h-5 w-5" />}
              accent="teal"
            />
            <StatCard
              label="Document Verification"
              value={dash.documentPendingCount}
              hint="Pending or more docs requested"
              icon={<FileSearch className="h-5 w-5" />}
              accent="warning"
            />
            <StatCard
              label="Approval Decisions"
              value={dash.approvalPendingCount}
              hint="Awaiting final amount decision"
              icon={<CheckCircle2 className="h-5 w-5" />}
              accent="gold"
            />
          </div>
        )
      )}

      {/* Charts + Assignments Summary */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="insure-card rounded-2xl p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#101D33]">
                Stage Workload Distribution
              </h2>
              <p className="text-xs text-[#526174]">
                Real-time breakdown across pending review stages
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#526174', fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#526174', fontSize: 12 }} />
                <Tooltip
                  cursor={{ fill: 'rgba(16, 29, 51, 0.04)' }}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid rgba(16,29,51,0.1)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={64}>
                  {stageChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="insure-card flex flex-col justify-between rounded-2xl p-6 lg:col-span-5">
          <div>
            <h2 className="font-display text-base font-bold text-[#101D33]">
              My Assigned Claims ({assignments.length})
            </h2>
            <p className="mt-0.5 text-xs text-[#526174]">
              Claims assigned directly to your officer account
            </p>

            <div className="mt-4 space-y-2.5">
              {assignments.length === 0 ? (
                <p className="rounded-xl bg-[#F7F8F6] p-4 text-xs text-[#526174]">
                  No explicit assignments yet. Open any claim in the queue and click "Assign to Me".
                </p>
              ) : (
                assignments.slice(0, 5).map((asn) => (
                  <Link
                    key={asn.id}
                    to={`/officer/claims/${encodeURIComponent(asn.claimId)}`}
                    className="flex items-center justify-between rounded-xl border border-[#101D33]/8 bg-[#F7F8F6] px-3.5 py-2.5 text-xs transition hover:border-[#0F9F91]"
                  >
                    <span className="font-mono font-semibold text-[#101D33]">
                      {asn.claimId}
                    </span>
                    <StatusBadge status={asn.assignmentStatus} />
                  </Link>
                ))
              )}
            </div>
          </div>

          <Link
            to="/officer/history"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9F91] hover:underline"
          >
            View All Assignments & History
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Pending Claims Preview */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#101D33]">
              Active Review Queue Preview
            </h2>
            <p className="text-xs text-[#526174]">
              Click Review to open policy details, S3 evidence, and decision controls
            </p>
          </div>
          <Link
            to="/officer/queue"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F9F91] hover:underline"
          >
            Open Full Queue
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {pendingQuery.isLoading ? (
          <TableSkeleton rows={4} />
        ) : (
          <div className="insure-card overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#101D33]/8 bg-[#F7F8F6] text-xs font-semibold text-[#526174] uppercase">
                  <tr>
                    <th className="px-5 py-3">Claim #</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Policy</th>
                    <th className="px-5 py-3">Requested</th>
                    <th className="px-5 py-3">Stages</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#101D33]/6">
                  {pending.map((claim) => (
                    <tr key={claim.id} className="hover:bg-[#F7F8F6]/60">
                      <td className="px-5 py-3 font-mono text-xs font-bold text-[#101D33]">
                        {claim.claimNumber}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-[#526174]">
                        {claim.customerId}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-[#526174]">
                        {claim.policyId}
                      </td>
                      <td className="px-5 py-3 font-semibold text-[#101D33] tabular-nums">
                        {formatINR(claim.requestedAmount)}
                      </td>
                      <td className="px-5 py-3 text-xs text-[#526174]">
                        Policy: <strong>{claim.policyStatus}</strong> • Docs:{' '}
                        <strong>{claim.documentStatus}</strong>
                        <p className="text-[11px]">{formatEnumLabel(claim.incidentType)} • {formatDate(claim.incidentDate)}</p>
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={claim.overallStatus} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          to={`/officer/claims/${encodeURIComponent(claim.claimNumber)}`}
                          className="rounded-lg bg-[#0F9F91] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0c877b]"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {pending.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-sm text-[#526174]">
                        No pending claims currently awaiting review.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
