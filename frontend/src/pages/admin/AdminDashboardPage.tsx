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
import { ArrowRight, Shield, UserCheck, UserCog, Users } from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import { extractApiError } from '../../api/axiosClient';
import { StatCardsSkeleton } from '../../components/LoadingSkeleton';
import { ErrorBanner, StatCard } from '../../components/StateFeedback';

export function AdminDashboardPage() {
  const summaryQuery = useQuery({
    queryKey: ['admin-system-summary'],
    queryFn: adminApi.getSystemSummary,
  });

  const policiesQuery = useQuery({
    queryKey: ['admin-policies', 0],
    queryFn: () => adminApi.listPolicies(0, 50),
  });

  const summary = summaryQuery.data;
  const policies = policiesQuery.data?.content || [];
  const activePoliciesCount = policies.filter((p) => p.status === 'ACTIVE').length;

  const userChartData = summary
    ? [
        { name: 'Customers', value: summary.totalCustomers, fill: '#0F9F91' },
        { name: 'Total Officers', value: summary.totalOfficers, fill: '#172A46' },
        { name: 'Active Officers', value: summary.activeOfficers, fill: '#16865B' },
        { name: 'Admins', value: summary.totalAdmins, fill: '#C6A66B' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#101D33] p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-xs font-semibold tracking-wider text-[#C6A66B] uppercase">
            Platform Administration
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold">
            {summary?.platformName || 'InsureFlow'} System Overview
          </h1>
          <p className="mt-1 text-sm text-white/75">
            Live account counts from User Service & Policy registry from Policy Service
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/officers"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F9F91] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#16866F]"
          >
            Manage Officers
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/admin/policies"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-[#172A46] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
          >
            Manage Policies
          </Link>
        </div>
      </div>

      {summaryQuery.isError && (
        <ErrorBanner
          message={extractApiError(summaryQuery.error).message}
          onRetry={() => summaryQuery.refetch()}
        />
      )}

      {summaryQuery.isLoading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        summary && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Registered Users"
              value={summary.totalUsers}
              hint={`${summary.totalCustomers} Customers • ${summary.totalAdmins} Admin(s)`}
              icon={<Users className="h-5 w-5" />}
              accent="navy"
            />
            <StatCard
              label="Review Officers"
              value={summary.totalOfficers}
              hint={`${summary.activeOfficers} currently enabled`}
              icon={<UserCog className="h-5 w-5" />}
              accent="teal"
            />
            <StatCard
              label="Active Officers"
              value={summary.activeOfficers}
              hint="Authorized for claim review"
              icon={<UserCheck className="h-5 w-5" />}
              accent="success"
            />
            <StatCard
              label="Vehicle Policies"
              value={policiesQuery.data?.totalElements ?? policies.length}
              hint={`${activePoliciesCount} Active in Policy Service`}
              icon={<Shield className="h-5 w-5" />}
              accent="gold"
            />
          </div>
        )
      )}

      <div className="insure-card rounded-2xl p-6">
        <h2 className="font-display text-base font-bold text-[#101D33]">
          Platform Account Distribution
        </h2>
        <p className="text-xs text-[#526174]">
          Returned by GET /api/admin/system/summary
        </p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={userChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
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
              <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={64}>
                {userChartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
