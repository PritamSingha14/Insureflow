import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Shield, X } from 'lucide-react';
import { z } from 'zod';
import { adminApi } from '../../api/adminApi';
import { extractApiError } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { createPolicySchema } from '../../schemas/validation';
import type { PolicyStatus } from '../../types/api';
import { StatusBadge } from '../../components/StatusBadge';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { ErrorBanner } from '../../components/StateFeedback';
import { formatDate, formatEnumLabel, formatINR } from '../../utils/format';

type CreatePolicyValues = z.infer<typeof createPolicySchema>;

const POLICY_STATUSES: PolicyStatus[] = [
  'ACTIVE',
  'SUSPENDED',
  'EXPIRED',
  'CANCELLED',
];

export function AdminPoliciesPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);

  const policiesQuery = useQuery({
    queryKey: ['admin-policies'],
    queryFn: () => adminApi.listPolicies(0, 50),
  });

  const form = useForm<CreatePolicyValues>({
    resolver: zodResolver(createPolicySchema),
    defaultValues: {
      policyNumber: '',
      customerId: 'USR101',
      policyType: 'COMPREHENSIVE_VEHICLE',
      vehicleRegistrationNumber: '',
      vehicleModel: '',
      startDate: '2026-01-01',
      expiryDate: '2027-01-01',
      coverageAmount: 500000,
      restrictions: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: (vals: CreatePolicyValues) =>
      adminApi.createPolicy({
        ...vals,
        coverageAmount: Number(vals.coverageAmount),
        restrictions: vals.restrictions?.trim() || undefined,
      }),
    onSuccess: (created) => {
      showToast({
        variant: 'success',
        title: `Policy ${created.policyNumber} created`,
        description: `Assigned to customer ${created.customerId}.`,
      });
      setModalOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['admin-policies'] });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Policy creation failed',
        description: extractApiError(err).message,
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ policyId, status }: { policyId: string; status: PolicyStatus }) =>
      adminApi.updatePolicyStatus(policyId, status),
    onSuccess: (updated) => {
      showToast({
        variant: 'success',
        title: `Policy ${updated.policyNumber} updated to ${updated.status}`,
      });
      queryClient.invalidateQueries({ queryKey: ['admin-policies'] });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Status update failed',
        description: extractApiError(err).message,
      });
    },
  });

  const policies = policiesQuery.data?.content || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#101D33]">
            Vehicle Policy Registry
          </h1>
          <p className="mt-1 text-sm text-[#526174]">
            Create customer vehicle policies and manage policy active/suspended/expired status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F9F91] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0c877b]"
        >
          <Plus className="h-4 w-4" />
          Preload New Policy
        </button>
      </div>

      {policiesQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : policiesQuery.isError ? (
        <ErrorBanner
          message={extractApiError(policiesQuery.error).message}
          onRetry={() => policiesQuery.refetch()}
        />
      ) : (
        <div className="insure-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#101D33]/8 bg-[#F7F8F6] text-xs font-semibold text-[#526174] uppercase">
                <tr>
                  <th className="px-5 py-3.5">Policy #</th>
                  <th className="px-5 py-3.5">Customer ID</th>
                  <th className="px-5 py-3.5">Vehicle & Plan</th>
                  <th className="px-5 py-3.5">Validity</th>
                  <th className="px-5 py-3.5">Coverage / Available</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Update Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#101D33]/6">
                {policies.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F8F6]/60">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#101D33]">
                      {p.policyNumber}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#526174]">
                      {p.customerId}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <p className="font-semibold text-[#101D33]">
                        {p.vehicleModel} ({p.vehicleRegistrationNumber})
                      </p>
                      <p className="text-[#526174]">{formatEnumLabel(p.policyType)}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#526174]">
                      {formatDate(p.startDate)} → {formatDate(p.expiryDate)}
                    </td>
                    <td className="px-5 py-3.5 text-xs tabular-nums">
                      <p className="font-bold text-[#16865B]">
                        {formatINR(p.availableCoverageAmount)} avail
                      </p>
                      <p className="text-[#526174]">
                        Total {formatINR(p.coverageAmount)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <select
                        value={p.status}
                        disabled={statusMutation.isPending}
                        onChange={(e) =>
                          statusMutation.mutate({
                            policyId: p.id,
                            status: e.target.value as PolicyStatus,
                          })
                        }
                        className="rounded-lg border border-[#101D33]/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#101D33]"
                      >
                        {POLICY_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Policy Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101D33]/60 p-4 backdrop-blur-[2px]">
          <div className="insure-card-elevated max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#101D33]/10 pb-4">
              <div className="flex items-center gap-2.5">
                <Shield className="h-5 w-5 text-[#0F9F91]" />
                <h2 className="font-display text-lg font-bold text-[#101D33]">
                  Preload Vehicle Policy
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[#526174] hover:bg-[#F7F8F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={form.handleSubmit((vals) => createMutation.mutate(vals))}
              className="mt-5 space-y-3.5"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">
                    Policy Number
                  </label>
                  <input
                    type="text"
                    placeholder="POL1007"
                    {...form.register('policyNumber')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 font-mono text-sm"
                  />
                  {form.formState.errors.policyNumber && (
                    <p className="mt-1 text-xs text-[#D94F55]">
                      {form.formState.errors.policyNumber.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">
                    Customer ID
                  </label>
                  <input
                    type="text"
                    placeholder="USR101"
                    {...form.register('customerId')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 font-mono text-sm"
                  />
                  {form.formState.errors.customerId && (
                    <p className="mt-1 text-xs text-[#D94F55]">
                      {form.formState.errors.customerId.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">
                    Policy Type
                  </label>
                  <select
                    {...form.register('policyType')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 text-sm"
                  >
                    <option value="COMPREHENSIVE_VEHICLE">Comprehensive Vehicle</option>
                    <option value="ZERO_DEPRECIATION_VEHICLE">Zero Depreciation</option>
                    <option value="THIRD_PARTY_VEHICLE">Third Party Vehicle</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">
                    Coverage Amount (INR)
                  </label>
                  <input
                    type="number"
                    min={1}
                    {...form.register('coverageAmount', { valueAsNumber: true })}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">
                    Vehicle Model
                  </label>
                  <input
                    type="text"
                    placeholder="Honda City ZX"
                    {...form.register('vehicleModel')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">
                    Registration Number
                  </label>
                  <input
                    type="text"
                    placeholder="MH14XY9001"
                    {...form.register('vehicleRegistrationNumber')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">
                    Start Date
                  </label>
                  <input
                    type="date"
                    {...form.register('startDate')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    {...form.register('expiryDate')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101D33]">
                  Restrictions (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. THIRD_PARTY_ONLY or leave empty"
                  {...form.register('restrictions')}
                  className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 font-mono text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#101D33]/15 px-4 py-2 text-xs font-semibold text-[#101D33]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="rounded-xl bg-[#0F9F91] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0c877b]"
                >
                  {createMutation.isPending ? 'Saving...' : 'Create Policy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
