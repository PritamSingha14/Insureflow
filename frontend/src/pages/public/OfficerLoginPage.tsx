import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Lock, Mail, Shield } from 'lucide-react';
import { z } from 'zod';
import { BrandLogo } from '../../components/BrandLogo';
import { ThemeToggle } from '../../components/ThemeToggle';
import { FullPageLoader } from '../../components/LoadingSkeleton';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../api/axiosClient';
import { loginSchema } from '../../schemas/validation';

type LoginFormValues = z.infer<typeof loginSchema>;

export function OfficerLoginPage() {
  const { user, isLoading, login, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  if (isLoading) {
    return <FullPageLoader message="Checking existing session..." />;
  }

  if (user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const loggedUser = await login(values);
      if (loggedUser.role === 'CUSTOMER') {
        await logout();
        setServerError(
          'Customer accounts cannot sign in through the Officer Portal. Use the Customer Sign In page.',
        );
        return;
      }
      showToast({
        variant: 'success',
        title: `Signed in as ${loggedUser.fullName}`,
        description: `Role: ${loggedUser.role}`,
      });
      navigate(getRoleHomePath(loggedUser.role), { replace: true });
    } catch (err) {
      setServerError(extractApiError(err).message);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#111827] px-4 py-12 dark:bg-[#0B0F17]">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <ThemeToggle />
      </div>

      <div className="mb-8">
        <BrandLogo variant="light" showTagline />
      </div>

      <div className="insure-card-elevated w-full max-w-md rounded-2xl p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#111827] text-white dark:bg-[#2563EB]">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
              Officer & Admin Portal
            </h1>
            <p className="text-sm text-[#4B5563] dark:text-[#94A3B8]">
              Authorized claims officers & system administrators
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-[#E5E7EB] bg-[#F5F6F8] px-4 py-3 text-sm text-[#4B5563] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#94A3B8]">
          Officer accounts cannot self-register. Accounts are created and enabled by an InsureFlow Administrator.
        </div>

        {serverError && (
          <div className="mt-4 rounded-xl border border-[#D94F55]/30 bg-[#D94F55]/8 px-4 py-3 text-sm text-[#D94F55]">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          <div>
            <label className="block text-sm font-semibold text-[#111827] dark:text-[#E5E7EB]">
              Official Email
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#6B7280]" />
              <input
                type="email"
                placeholder="officer@insureflow.local"
                {...register('email')}
                className="w-full rounded-xl border border-[#D1D5DB] bg-white py-2.5 pr-4 pl-10 text-sm text-[#111827] focus:border-[#2045E8] focus:outline-none"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs text-[#D94F55]">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#111827] dark:text-[#E5E7EB]">
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#6B7280]" />
              <input
                type="password"
                placeholder="Enter password"
                {...register('password')}
                className="w-full rounded-xl border border-[#D1D5DB] bg-white py-2.5 pr-4 pl-10 text-sm text-[#111827] focus:border-[#2045E8] focus:outline-none"
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-[#D94F55]">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1F2937] disabled:opacity-60 dark:bg-[#2045E8] dark:hover:bg-[#1838c8]"
          >
            {isSubmitting ? 'Authenticating...' : 'Enter Claims Workspace'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-6 border-t border-[#E5E7EB] pt-4 text-center text-sm text-[#4B5563] dark:border-[#1E2636] dark:text-[#9CA3AF]">
          Policyholder?{' '}
          <Link to="/login" className="font-semibold text-[#2045E8] hover:underline dark:text-[#60A5FA]">
            Sign in on Customer Portal
          </Link>
        </p>
      </div>
    </div>
  );
}
