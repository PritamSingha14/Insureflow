import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { History, Search } from 'lucide-react';
import { reviewApi } from '../../api/reviewApi';
import { claimApi } from '../../api/claimApi';
import { extractApiError } from '../../api/axiosClient';
import { StatusBadge } from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { EmptyState, ErrorBanner } from '../../components/StateFeedback';
import { formatDateTime, formatEnumLabel, formatINR } from '../../utils/format';

export function OfficerHistoryPage() {
  const [claimSearch, setClaimSearch] = useState('CLM-2026-000008');
  const [selectedClaim, setSelectedClaim] = useState('CLM-2026-000008');

  const assignmentsQuery = useQuery({
    queryKey: ['officer-assignments'],
    queryFn: reviewApi.getMyAssignments,
  });

  const reviewHistoryQuery = useQuery({
    queryKey: ['officer-review-history', selectedClaim],
    queryFn: () => reviewApi.getReviewHistory(selectedClaim),
    enabled: Boolean(selectedClaim),
    retry: false,
  });

  const claimHistoryQuery = useQuery({
    queryKey: ['claim-history', selectedClaim],
    queryFn: () => claimApi.getHistory(selectedClaim),
    enabled: Boolean(selectedClaim),
    retry: false,
  });

  const assignments = assignmentsQuery.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#101D33]">
          Review History & Assigned Cases
        </h1>
        <p className="mt-1 text-sm text-[#526174]">
          Inspect your assigned claims and view audit decisions across any Claim Number.
        </p>
      </div>

      {/* Assignments Table */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-bold text-[#101D33]">
          My Assigned Claims ({assignments.length})
        </h2>
        {assignmentsQuery.isLoading ? (
          <TableSkeleton rows={3} />
        ) : assignments.length === 0 ? (
          <EmptyState
            icon={<History className="h-6 w-6" />}
            title="No assigned claims yet"
            description="Claim assignments created via the Review Workspace appear here."
          />
        ) : (
          <div className="insure-card overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#101D33]/8 bg-[#F7F8F6] text-xs font-semibold text-[#526174] uppercase">
                  <tr>
                    <th className="px-5 py-3">Claim ID</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Assigned At</th>
                    <th className="px-5 py-3">Updated</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#101D33]/6">
                  {assignments.map((asn) => (
                    <tr key={asn.id} className="hover:bg-[#F7F8F6]/60">
                      <td className="px-5 py-3 font-mono text-xs font-bold text-[#101D33]">
                        {asn.claimId}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={asn.assignmentStatus} />
                      </td>
                      <td className="px-5 py-3 text-xs text-[#526174]">
                        {formatDateTime(asn.assignedAt)}
                      </td>
                      <td className="px-5 py-3 text-xs text-[#526174]">
                        {formatDateTime(asn.updatedAt)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setClaimSearch(asn.claimId);
                              setSelectedClaim(asn.claimId);
                            }}
                            className="rounded-lg border border-[#101D33]/15 px-3 py-1.5 text-xs font-semibold text-[#101D33] hover:bg-[#F7F8F6]"
                          >
                            Audit Log
                          </button>
                          <Link
                            to={`/officer/claims/${encodeURIComponent(asn.claimId)}`}
                            className="rounded-lg bg-[#0F9F91] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0c877b]"
                          >
                            Open Workspace
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Audit Lookup */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (claimSearch.trim()) setSelectedClaim(claimSearch.trim());
        }}
        className="insure-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#526174]" />
          <input
            type="text"
            value={claimSearch}
            onChange={(e) => setClaimSearch(e.target.value)}
            placeholder="Inspect decision history by Claim Number (e.g. CLM-2026-000008)"
            className="w-full rounded-xl border border-[#101D33]/15 bg-[#F7F8F6] py-2.5 pr-4 pl-10 font-mono text-sm text-[#101D33] focus:border-[#0F9F91] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-[#101D33] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#172A46]"
        >
          Inspect Claim Decisions
        </button>
      </form>

      {reviewHistoryQuery.isError && (
        <ErrorBanner message={extractApiError(reviewHistoryQuery.error).message} />
      )}

      {selectedClaim && !reviewHistoryQuery.isError && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="insure-card rounded-2xl p-6">
            <h3 className="font-display text-base font-bold text-[#101D33]">
              Officer Review Decisions ({selectedClaim})
            </h3>
            <div className="mt-4 space-y-3">
              {(reviewHistoryQuery.data || []).length === 0 ? (
                <p className="text-xs text-[#526174]">No review decisions recorded.</p>
              ) : (
                reviewHistoryQuery.data?.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-xl border border-[#101D33]/8 bg-[#F7F8F6] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#101D33]">
                        {formatEnumLabel(d.stage)}
                      </span>
                      <StatusBadge status={d.decision} />
                    </div>
                    {d.approvedAmount !== null && d.approvedAmount !== undefined && (
                      <p className="mt-1 font-semibold text-[#16865B]">
                        Approved Amount: {formatINR(d.approvedAmount)}
                      </p>
                    )}
                    {d.remarks && <p className="mt-1 text-[#526174]">{d.remarks}</p>}
                    <p className="mt-1.5 font-mono text-[10px] text-[#526174]">
                      Officer {d.officerId} • {formatDateTime(d.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="insure-card rounded-2xl p-6">
            <h3 className="font-display text-base font-bold text-[#101D33]">
              Claim Lifecycle Transitions ({selectedClaim})
            </h3>
            <div className="mt-4 space-y-3">
              {(claimHistoryQuery.data || []).length === 0 ? (
                <p className="text-xs text-[#526174]">No transition logs available.</p>
              ) : (
                claimHistoryQuery.data?.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl border border-[#101D33]/8 bg-[#F7F8F6] p-3.5 text-xs"
                  >
                    <p className="font-semibold text-[#101D33]">
                      <span className="font-mono">{h.stage}</span>: {h.oldStatus} →{' '}
                      <strong>{h.newStatus}</strong>
                    </p>
                    {h.remarks && <p className="mt-1 text-[#526174]">{h.remarks}</p>}
                    <p className="mt-1.5 font-mono text-[10px] text-[#526174]">
                      By {h.changedBy} • {formatDateTime(h.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
