import { useMemo, useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  FileText,
  LayoutGrid,
  ListFilter,
  Search,
  Table2,
  Wallet,
} from 'lucide-react';
import { claimApi } from '../../api/claimApi';
import { paymentApi } from '../../api/paymentApi';
import { extractApiError } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { EmptyState, ErrorBanner } from '../../components/StateFeedback';
import { StatusBadge } from '../../components/StatusBadge';
import type { ClaimResponse, OverallStatus, PaymentResponse } from '../../types/api';
import { formatDate, formatDateTime, formatEnumLabel, formatINR } from '../../utils/format';

const STATUS_OPTIONS: (OverallStatus | 'ALL')[] = [
  'ALL',
  'DRAFT',
  'SUBMITTED',
  'IN_REVIEW',
  'MORE_INFO_REQUIRED',
  'APPROVED',
  'PAYMENT_PENDING',
  'SETTLED',
  'REJECTED',
];

type SortOrder = 'newest' | 'oldest' | 'amount_desc' | 'amount_asc';

export function MyClaimsPage() {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OverallStatus | 'ALL'>('ALL');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  const [directLookup, setDirectLookup] = useState('');
  const [lookupResult, setLookupResult] = useState<ClaimResponse | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const claimsQuery = useQuery({
    queryKey: ['customer-claims', user?.id],
    queryFn: () => claimApi.getCustomerClaims(user!.id, 0, 50),
    enabled: Boolean(user?.id),
  });

  const claims = useMemo(() => claimsQuery.data?.content ?? [], [claimsQuery.data]);

  const filteredClaims = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = claims.filter((c) => {
      const matchesStatus = statusFilter === 'ALL' || c.overallStatus === statusFilter;
      const matchesSearch =
        !q ||
        c.claimNumber.toLowerCase().includes(q) ||
        c.policyId.toLowerCase().includes(q) ||
        c.incidentDescription.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortOrder === 'amount_desc') {
        return b.requestedAmount - a.requestedAmount;
      }
      if (sortOrder === 'amount_asc') {
        return a.requestedAmount - b.requestedAmount;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [claims, search, statusFilter, sortOrder]);

  // Fetch simulated payment details for claims that reached approval/settlement
  const payableClaims = claims.filter((c) =>
    ['APPROVED', 'PAYMENT_PENDING', 'SETTLED'].includes(c.overallStatus),
  );

  const paymentQueries = useQueries({
    queries: payableClaims.map((claim) => ({
      queryKey: ['payment-by-claim', claim.claimNumber],
      queryFn: () => paymentApi.getByClaim(claim.claimNumber),
      retry: false,
    })),
  });

  const payments: PaymentResponse[] = paymentQueries
    .map((q) => q.data)
    .filter((p): p is PaymentResponse => Boolean(p));

  const handleDirectLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = directLookup.trim();
    if (!val) return;
    setLookupError(null);
    setLookupResult(null);
    try {
      const found = await claimApi.getClaim(val);
      setLookupResult(found);
    } catch (err) {
      setLookupError(extractApiError(err).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#101D33]">
            My Claims & Settlement History
          </h1>
          <p className="mt-1 text-sm text-[#526174]">
            Search, filter, and open detailed stage tracking for every claim filed under your account.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#101D33]/12 bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'table'
                ? 'bg-[#101D33] text-white'
                : 'text-[#526174] hover:text-[#101D33]'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'cards'
                ? 'bg-[#101D33] text-white'
                : 'text-[#526174] hover:text-[#101D33]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Cards
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="insure-card grid gap-3 rounded-2xl p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#526174]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by claim #, policy ID, or incident..."
            className="w-full rounded-xl border border-[#101D33]/15 bg-[#F7F8F6] py-2 pr-4 pl-10 text-sm text-[#101D33] focus:border-[#0F9F91] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 sm:col-span-4">
          <ListFilter className="h-4 w-4 shrink-0 text-[#526174]" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OverallStatus | 'ALL')}
            className="w-full rounded-xl border border-[#101D33]/15 bg-[#F7F8F6] px-3 py-2 text-sm text-[#101D33] focus:border-[#0F9F91] focus:bg-white focus:outline-none"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st === 'ALL' ? 'All Claim Statuses' : formatEnumLabel(st)}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            className="w-full rounded-xl border border-[#101D33]/15 bg-[#F7F8F6] px-3 py-2 text-sm text-[#101D33] focus:border-[#0F9F91] focus:bg-white focus:outline-none"
          >
            <option value="newest">Newest Submitted</option>
            <option value="oldest">Oldest First</option>
            <option value="amount_desc">Amount: High to Low</option>
            <option value="amount_asc">Amount: Low to High</option>
          </select>
        </div>
      </div>

      {claimsQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : claimsQuery.isError ? (
        <ErrorBanner
          message={extractApiError(claimsQuery.error).message}
          onRetry={() => claimsQuery.refetch()}
        />
      ) : filteredClaims.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No matching claims found"
          description="Try clearing your filters or file a new motor insurance claim."
        />
      ) : viewMode === 'table' ? (
        <div className="insure-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#101D33]/8 bg-[#F7F8F6] text-xs font-semibold text-[#526174] uppercase">
                <tr>
                  <th className="px-5 py-3.5">Claim #</th>
                  <th className="px-5 py-3.5">Policy</th>
                  <th className="px-5 py-3.5">Incident Date</th>
                  <th className="px-5 py-3.5">Requested</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Submitted</th>
                  <th className="px-5 py-3.5">Last Updated</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#101D33]/6">
                {filteredClaims.map((claim) => (
                  <tr key={claim.id} className="transition hover:bg-[#F7F8F6]/60">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#101D33]">
                      {claim.claimNumber}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#526174]">
                      {claim.policyId}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#101D33]">
                      {formatDate(claim.incidentDate)}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#101D33] tabular-nums">
                      {formatINR(claim.requestedAmount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={claim.overallStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#526174]">
                      {formatDateTime(claim.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#526174]">
                      {formatDateTime(claim.updatedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={`/customer/tracking?claim=${encodeURIComponent(claim.claimNumber)}`}
                        className="rounded-lg bg-[#0F9F91] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0c877b]"
                      >
                        Track & Docs
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredClaims.map((claim) => (
            <div key={claim.id} className="insure-card rounded-2xl p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-[#0F9F91]">
                    {claim.claimNumber}
                  </span>
                  <p className="mt-1 text-sm font-bold text-[#101D33]">
                    {formatEnumLabel(claim.incidentType)} • Policy {claim.policyId}
                  </p>
                </div>
                <StatusBadge status={claim.overallStatus} />
              </div>
              <p className="mt-2.5 line-clamp-2 text-xs text-[#526174]">
                {claim.incidentDescription}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#F7F8F6] p-3 text-xs">
                <div>
                  <span className="text-[#526174]">Requested:</span>{' '}
                  <strong className="text-[#101D33] tabular-nums">
                    {formatINR(claim.requestedAmount)}
                  </strong>
                </div>
                <div>
                  <span className="text-[#526174]">Approved:</span>{' '}
                  <strong className="text-[#16865B] tabular-nums">
                    {claim.approvedAmount !== null
                      ? formatINR(claim.approvedAmount)
                      : 'Pending'}
                  </strong>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-[#526174]">
                <span>Updated {formatDateTime(claim.updatedAt)}</span>
                <Link
                  to={`/customer/tracking?claim=${encodeURIComponent(claim.claimNumber)}`}
                  className="font-semibold text-[#0F9F91] hover:underline"
                >
                  Open Timeline →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Customer Simulated Payment History */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-[#0F9F91]" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#101D33]">
              Simulated Payment History
            </h2>
            <p className="text-xs text-[#526174]">
              Simulated payouts are backend-managed settlements (no real bank transfers occur).
            </p>
          </div>
        </div>

        {payments.length === 0 ? (
          <div className="insure-card rounded-xl px-5 py-6 text-sm text-[#526174]">
            No approved or settled payment records yet for your claims.
          </div>
        ) : (
          <div className="insure-card overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#101D33]/8 bg-[#F7F8F6] text-xs font-semibold text-[#526174] uppercase">
                  <tr>
                    <th className="px-5 py-3">Payment ID</th>
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-5 py-3">Claim #</th>
                    <th className="px-5 py-3">Approved Amount</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Attempts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#101D33]/6">
                  {payments.map((pay) => (
                    <tr key={pay.id}>
                      <td className="px-5 py-3 font-mono text-xs text-[#526174]">{pay.id}</td>
                      <td className="px-5 py-3 font-mono text-xs font-bold text-[#101D33]">
                        {pay.paymentReference}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-[#0F9F91]">
                        {pay.claimNumber}
                      </td>
                      <td className="px-5 py-3 font-semibold text-[#16865B] tabular-nums">
                        {formatINR(pay.approvedAmount)}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={pay.paymentStatus} />
                      </td>
                      <td className="px-5 py-3 text-xs text-[#526174]">
                        {pay.attempts?.length ?? 0} attempt(s)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Claim Ownership Security Check Box */}
      <form
        onSubmit={handleDirectLookup}
        className="insure-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={directLookup}
          onChange={(e) => setDirectLookup(e.target.value)}
          placeholder="Direct Claim Lookup by Number (e.g. CLM-2026-000001)"
          className="flex-1 rounded-xl border border-[#101D33]/15 bg-[#F7F8F6] px-3.5 py-2 text-sm text-[#101D33] focus:border-[#0F9F91] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-xl bg-[#101D33] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172A46]"
        >
          Lookup Claim
        </button>
      </form>
      {lookupError && <ErrorBanner title="Claim Lookup Restricted / Not Found" message={lookupError} />}
      {lookupResult && (
        <div className="rounded-xl border border-[#16865B]/30 bg-[#16865B]/8 p-4 text-sm text-[#101D33]">
          Found <strong>{lookupResult.claimNumber}</strong> ({lookupResult.overallStatus}) —{' '}
          <Link
            to={`/customer/tracking?claim=${encodeURIComponent(lookupResult.claimNumber)}`}
            className="font-semibold text-[#0F9F91] underline"
          >
            Open Tracking
          </Link>
        </div>
      )}
    </div>
  );
}
