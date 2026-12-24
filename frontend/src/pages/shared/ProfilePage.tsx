import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, Save, UserCheck } from 'lucide-react';
import { z } from 'zod';
import { userApi } from '../../api/userApi';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { changePasswordSchema, updateProfileSchema } from '../../schemas/validation';
import { formatDateTime, formatEnumLabel } from '../../utils/format';

type ProfileForm = z.infer<typeof updateProfileSchema>;
type PasswordForm = z.infer<typeof changePasswordSchema>;

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(updateProfileSchema),
    values: {
      fullName: user?.fullName || '',
      phoneNumber: user?.phoneNumber || '',
    },
  });

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const onSaveProfile = async (values: ProfileForm) => {
    try {
      await userApi.updateMe(values);
      await refreshUser();
      showToast({
        variant: 'success',
        title: 'Profile updated',
        description: 'Account details synced with User Service.',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Update failed',
        description: extractApiError(err).message,
      });
    }
  };

  const onChangePassword = async (values: PasswordForm) => {
    try {
      await authApi.changePassword(values);
      await refreshUser();
      passwordForm.reset();
      showToast({
        variant: 'success',
        title: 'Password changed',
        description: 'Your BCrypt credentials have been updated.',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Password update failed',
        description: extractApiError(err).message,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#101D33]">
          Account Profile & Security
        </h1>
        <p className="mt-1 text-sm text-[#526174]">
          Manage your contact details and credentials stored in InsureFlow User Service.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="insure-card rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center gap-3 border-b border-[#101D33]/8 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F9F91]/10 text-[#0F9F91]">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#101D33]">
                Identity & Contact Information
              </h2>
              <p className="text-xs text-[#526174]">
                User ID: <span className="font-mono font-semibold">{user?.id}</span> •{' '}
                Role: {formatEnumLabel(user?.role)}
              </p>
            </div>
          </div>

          <form
            onSubmit={profileForm.handleSubmit(onSaveProfile)}
            className="mt-5 space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#101D33]">
                  Email (Read-Only)
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.email || ''}
                  className="mt-1.5 w-full rounded-xl border border-[#101D33]/10 bg-[#F7F8F6] px-3.5 py-2.5 text-sm text-[#526174]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#101D33]">
                  Member Since
                </label>
                <input
                  type="text"
                  disabled
                  value={formatDateTime(user?.createdAt)}
                  className="mt-1.5 w-full rounded-xl border border-[#101D33]/10 bg-[#F7F8F6] px-3.5 py-2.5 text-sm text-[#526174]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#101D33]">
                  Full Name
                </label>
                <input
                  type="text"
                  {...profileForm.register('fullName')}
                  className="mt-1.5 w-full rounded-xl border border-[#101D33]/15 bg-white px-3.5 py-2.5 text-sm text-[#101D33] focus:border-[#0F9F91] focus:outline-none"
                />
                {profileForm.formState.errors.fullName && (
                  <p className="mt-1 text-xs text-[#D94F55]">
                    {profileForm.formState.errors.fullName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101D33]">
                  Phone Number
                </label>
                <input
                  type="text"
                  {...profileForm.register('phoneNumber')}
                  className="mt-1.5 w-full rounded-xl border border-[#101D33]/15 bg-white px-3.5 py-2.5 text-sm text-[#101D33] focus:border-[#0F9F91] focus:outline-none"
                />
                {profileForm.formState.errors.phoneNumber && (
                  <p className="mt-1 text-xs text-[#D94F55]">
                    {profileForm.formState.errors.phoneNumber.message}
                  </p>
                )}
              </div>
            </div>

            {user?.officerProfile && (
              <div className="grid gap-3 rounded-xl border border-[#101D33]/10 bg-[#F7F8F6] p-4 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-semibold text-[#526174] uppercase">
                    Employee Code
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-[#101D33]">
                    {user.officerProfile.employeeCode}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#526174] uppercase">
                    Department
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#101D33]">
                    {user.officerProfile.department}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#526174] uppercase">
                    Designation
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#101D33]">
                    {user.officerProfile.designation}
                  </p>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={profileForm.formState.isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F9F91] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0c877b] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {profileForm.formState.isSubmitting ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        </div>

        <div className="insure-card rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-center gap-3 border-b border-[#101D33]/8 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#172A46]/10 text-[#172A46]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#101D33]">
                Update Password
              </h2>
              <p className="text-xs text-[#526174]">
                Requires current password confirmation
              </p>
            </div>
          </div>

          <form
            onSubmit={passwordForm.handleSubmit(onChangePassword)}
            className="mt-5 space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#101D33]">
                Current Password
              </label>
              <input
                type="password"
                {...passwordForm.register('currentPassword')}
                className="mt-1.5 w-full rounded-xl border border-[#101D33]/15 bg-white px-3.5 py-2.5 text-sm text-[#101D33] focus:border-[#0F9F91] focus:outline-none"
              />
              {passwordForm.formState.errors.currentPassword && (
                <p className="mt-1 text-xs text-[#D94F55]">
                  {passwordForm.formState.errors.currentPassword.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101D33]">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                {...passwordForm.register('newPassword')}
                className="mt-1.5 w-full rounded-xl border border-[#101D33]/15 bg-white px-3.5 py-2.5 text-sm text-[#101D33] focus:border-[#0F9F91] focus:outline-none"
              />
              {passwordForm.formState.errors.newPassword && (
                <p className="mt-1 text-xs text-[#D94F55]">
                  {passwordForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={passwordForm.formState.isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#101D33] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#172A46] disabled:opacity-60"
            >
              {passwordForm.formState.isSubmitting
                ? 'Updating password...'
                : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
