import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { ClipboardList, Search } from 'lucide-react';
import { reviewApi } from '../../api/reviewApi';
import { extractApiError } from '../../api/axiosClient';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { EmptyState, ErrorBanner } from '../../components/StateFeedback';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDate, formatDateTime, formatEnumLabel, formatINR } from '../../utils/format';

export type QueueStageFilter = 'ALL' | 'POLICY' | 'DOCUMENTS' | 'APPROVAL';

interface OfficerQueuePageProps {
  initialStageFilter?: QueueStageFilter;
  pageTitle?: string;
  pageDescription?: string;
}

export function OfficerQueuePage({
  initialStageFilter = 'ALL',
  pageTitle = 'Pending Claims Queue',
  pageDescription = 'Active claims awaiting policy, document, or approval review.',
}: OfficerQueuePageProps) {
  const navigate = useNavigate();
  const [stageFilter, setStageFilter] = useState<QueueStageFilter>(initialStageFilter);
  const [search, setSearch] = useState('');
  const [directClaimNumber, setDirectClaimNumber] = useState('');

  const pendingQuery = useQuery({
    queryKey: ['officer-pending', 0],
    queryFn: () => reviewApi.getPendingClaims(0, 50),
  });

  const claims = useMemo(() => pendingQuery.data?.content ?? [], [pendingQuery.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return claims.filter((c) => {
      const matchesSearch =
        !q ||
        c.claimNumber.toLowerCase().includes(q) ||
        c.customerId.toLowerCase().includes(q) ||
        c.policyId.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (stageFilter === 'POLICY') return c.policyStatus === 'PENDING';
      if (stageFilter === 'DOCUMENTS') {
        return (
          c.documentStatus === 'PENDING' ||
          c.documentStatus === 'MORE_DOCUMENTS_REQUIRED'
        );
      }
      if (stageFilter === 'APPROVAL') {
        return (
          c.policyStatus === 'VERIFIED' &&
          c.documentStatus === 'VERIFIED' &&
          c.approvalStatus !== 'APPROVED' &&
          c.approvalStatus !== 'REJECTED'
        );
      }
      return true;
    });
  }, [claims, search, stageFilter]);

  const handleOpenClaimByNumber = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = directClaimNumber.trim();
    if (clean) {
      navigate(`/officer/claims/${encodeURIComponent(clean)}`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#101D33]">{pageTitle}</h1>
        <p className="mt-1 text-sm text-[#526174]">{pageDescription}</p>
      </div>

      {/* Stage Filter Tabs + Direct Open */}
      <div className="insure-card flex flex-col gap-4 rounded-2xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: 'ALL', label: 'All Active Queue' },
              { key: 'POLICY', label: 'Policy Pending' },
              { key: 'DOCUMENTS', label: 'Document Review' },
              { key: 'APPROVAL', label: 'Ready for Approval' },
            ] as { key: QueueStageFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStageFilter(tab.key)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                stageFilter === tab.key
                  ? 'bg-[#101D33] text-white'
                  : 'bg-[#F7F8F6] text-[#526174] hover:text-[#101D33]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#526174]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter queue..."
              className="rounded-xl border border-[#101D33]/15 bg-[#F7F8F6] py-2 pr-3 pl-9 text-xs text-[#101D33] focus:border-[#0F9F91] focus:bg-white focus:outline-none"
            />
          </div>

          <form onSubmit={handleOpenClaimByNumber} className="flex gap-1.5">
            <input
              type="text"
              value={directClaimNumber}
              onChange={(e) => setDirectClaimNumber(e.target.value)}
              placeholder="Open Claim # (e.g. CLM-2026-000005)"
              className="rounded-xl border border-[#101D33]/15 bg-[#F7F8F6] px-3 py-2 font-mono text-xs text-[#101D33] focus:border-[#0F9F91] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#0F9F91] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0c877b]"
            >
              Open
            </button>
          </form>
        </div>
      </div>

      {pendingQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : pendingQuery.isError ? (
        <ErrorBanner
          message={extractApiError(pendingQuery.error).message}
          onRetry={() => pendingQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No claims match this stage filter"
          description="Try switching stages above or opening a specific claim by Claim Number."
        />
      ) : (
        <div className="insure-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#101D33]/8 bg-[#F7F8F6] text-xs font-semibold text-[#526174] uppercase">
                <tr>
                  <th className="px-5 py-3.5">Claim #</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Policy</th>
                  <th className="px-5 py-3.5">Incident</th>
                  <th className="px-5 py-3.5">Requested</th>
                  <th className="px-5 py-3.5">Policy Stage</th>
                  <th className="px-5 py-3.5">Docs Stage</th>
                  <th className="px-5 py-3.5">Overall</th>
                  <th className="px-5 py-3.5">Submitted</th>
                  <th className="px-5 py-3.5 text-right">Workspace</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#101D33]/6">
                {filtered.map((claim) => (
                  <tr key={claim.id} className="hover:bg-[#F7F8F6]/60">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#101D33]">
                      {claim.claimNumber}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#526174]">
                      {claim.customerId}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#526174]">
                      {claim.policyId}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <p className="font-semibold text-[#101D33]">
                        {formatEnumLabel(claim.incidentType)}
                      </p>
                      <p className="text-[#526174]">{formatDate(claim.incidentDate)}</p>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#101D33] tabular-nums">
                      {formatINR(claim.requestedAmount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={claim.policyStatus} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={claim.documentStatus} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={claim.overallStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#526174]">
                      {formatDateTime(claim.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={`/officer/claims/${encodeURIComponent(claim.claimNumber)}`}
                        className="rounded-lg bg-[#0F9F91] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0c877b]"
                      >
                        Review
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
  );
}
