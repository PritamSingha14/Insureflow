import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, UserCog, X } from 'lucide-react';
import { z } from 'zod';
import { adminApi } from '../../api/adminApi';
import { extractApiError } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { createOfficerSchema } from '../../schemas/validation';
import type { OfficerResponse } from '../../types/api';
import { StatusBadge } from '../../components/StatusBadge';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { ErrorBanner } from '../../components/StateFeedback';
import { formatDateTime } from '../../utils/format';

type CreateOfficerValues = z.infer<typeof createOfficerSchema>;

export function AdminOfficersPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [toggleTarget, setToggleTarget] = useState<OfficerResponse | null>(null);

  const officersQuery = useQuery({
    queryKey: ['admin-officers'],
    queryFn: () => adminApi.listOfficers(0, 50),
  });

  const form = useForm<CreateOfficerValues>({
    resolver: zodResolver(createOfficerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phoneNumber: '',
      initialPassword: '',
      employeeCode: '',
      department: 'Motor Claims',
      designation: 'Review Officer',
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateOfficerValues) => adminApi.createOfficer(values),
    onSuccess: (created) => {
      showToast({
        variant: 'success',
        title: `Officer ${created.fullName} created`,
        description: `Employee Code: ${created.employeeCode}. Officer must change initial password on first login.`,
      });
      setModalOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['admin-officers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-system-summary'] });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Unable to create officer',
        description: extractApiError(err).message,
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (officer: OfficerResponse) =>
      adminApi.updateOfficerStatus(officer.officerId, !officer.enabled),
    onSuccess: (updated) => {
      setToggleTarget(null);
      showToast({
        variant: 'success',
        title: `${updated.fullName} ${updated.enabled ? 'enabled' : 'disabled'}`,
      });
      queryClient.invalidateQueries({ queryKey: ['admin-officers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-system-summary'] });
    },
    onError: (err) => {
      setToggleTarget(null);
      showToast({
        variant: 'error',
        title: 'Status update failed',
        description: extractApiError(err).message,
      });
    },
  });

  const officers = officersQuery.data?.content || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#101D33]">
            Review Officer Management
          </h1>
          <p className="mt-1 text-sm text-[#526174]">
            Create officer accounts, assign employee codes, and enable or disable portal access.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F9F91] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0c877b]"
        >
          <Plus className="h-4 w-4" />
          Provision New Officer
        </button>
      </div>

      {officersQuery.isLoading ? (
        <TableSkeleton rows={4} />
      ) : officersQuery.isError ? (
        <ErrorBanner
          message={extractApiError(officersQuery.error).message}
          onRetry={() => officersQuery.refetch()}
        />
      ) : (
        <div className="insure-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#101D33]/8 bg-[#F7F8F6] text-xs font-semibold text-[#526174] uppercase">
                <tr>
                  <th className="px-5 py-3.5">Employee Code</th>
                  <th className="px-5 py-3.5">Name & Email</th>
                  <th className="px-5 py-3.5">Department / Role</th>
                  <th className="px-5 py-3.5">Account Status</th>
                  <th className="px-5 py-3.5">Created</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#101D33]/6">
                {officers.map((off) => (
                  <tr key={off.officerId} className="hover:bg-[#F7F8F6]/60">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#101D33]">
                      {off.employeeCode}
                      <p className="font-normal text-[#526174]">{off.officerId}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#101D33]">{off.fullName}</p>
                      <p className="text-xs text-[#526174]">{off.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <p className="font-medium text-[#101D33]">{off.department}</p>
                      <p className="text-[#526174]">{off.designation}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={off.enabled ? 'ACTIVE' : 'SUSPENDED'} />
                      {off.mustChangePassword && (
                        <p className="mt-1 text-[10px] font-semibold text-[#9A6814]">
                          Must change initial password
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#526174]">
                      {formatDateTime(off.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setToggleTarget(off)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          off.enabled
                            ? 'border border-[#D94F55]/30 text-[#D94F55] hover:bg-[#D94F55]/10'
                            : 'bg-[#16865B] text-white hover:bg-[#136f4b]'
                        }`}
                      >
                        {off.enabled ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Provision Officer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101D33]/60 p-4 backdrop-blur-[2px]">
          <div className="insure-card-elevated w-full max-w-lg rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#101D33]/10 pb-4">
              <div className="flex items-center gap-2.5">
                <UserCog className="h-5 w-5 text-[#0F9F91]" />
                <h2 className="font-display text-lg font-bold text-[#101D33]">
                  Provision Review Officer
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
                  <label className="block text-xs font-semibold text-[#101D33]">Full Name</label>
                  <input
                    type="text"
                    {...form.register('fullName')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 text-sm"
                  />
                  {form.formState.errors.fullName && (
                    <p className="mt-1 text-xs text-[#D94F55]">
                      {form.formState.errors.fullName.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">Employee Code</label>
                  <input
                    type="text"
                    placeholder="EMP-104"
                    {...form.register('employeeCode')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 font-mono text-sm"
                  />
                  {form.formState.errors.employeeCode && (
                    <p className="mt-1 text-xs text-[#D94F55]">
                      {form.formState.errors.employeeCode.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">Official Email</label>
                  <input
                    type="email"
                    {...form.register('email')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 text-sm"
                  />
                  {form.formState.errors.email && (
                    <p className="mt-1 text-xs text-[#D94F55]">
                      {form.formState.errors.email.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+919811112299"
                    {...form.register('phoneNumber')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">Department</label>
                  <input
                    type="text"
                    {...form.register('department')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101D33]">Designation</label>
                  <input
                    type="text"
                    {...form.register('designation')}
                    className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101D33]">
                  Initial Temporary Password (min 8 chars)
                </label>
                <input
                  type="password"
                  {...form.register('initialPassword')}
                  className="mt-1 w-full rounded-xl border border-[#101D33]/15 px-3 py-2 text-sm"
                />
                {form.formState.errors.initialPassword && (
                  <p className="mt-1 text-xs text-[#D94F55]">
                    {form.formState.errors.initialPassword.message}
                  </p>
                )}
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
                  {createMutation.isPending ? 'Creating...' : 'Create Officer Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.enabled ? 'Disable Officer Account?' : 'Enable Officer Account?'
        }
        description={
          toggleTarget?.enabled
            ? `${toggleTarget?.fullName} will no longer be able to log in or review claims.`
            : `${toggleTarget?.fullName} will regain access to the Review Officer Portal.`
        }
        tone={toggleTarget?.enabled ? 'danger' : 'primary'}
        confirmLabel={toggleTarget?.enabled ? 'Disable Account' : 'Enable Account'}
        isPending={statusMutation.isPending}
        onCancel={() => setToggleTarget(null)}
        onConfirm={() => toggleTarget && statusMutation.mutate(toggleTarget)}
      />
    </div>
  );
}
