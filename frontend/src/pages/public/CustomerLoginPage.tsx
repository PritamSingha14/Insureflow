import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { z } from 'zod';
import { BrandLogo } from '../../components/BrandLogo';
import { FollowText } from '../../components/FollowText';
import { ThemeToggle } from '../../components/ThemeToggle';
import { FullPageLoader } from '../../components/LoadingSkeleton';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../api/axiosClient';
import { loginSchema } from '../../schemas/validation';

type LoginFormValues = z.infer<typeof loginSchema>;

export function CustomerLoginPage() {
  const { user, isLoading, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);

  const requestedFrom = (location.state as { from?: string } | null)?.from;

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

  // Already logged-in users cannot stay on login; route straight to their portal
  if (user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const loggedUser = await login(values);
      showToast({
        variant: 'success',
        title: `Welcome back, ${loggedUser.fullName}`,
        description: 'Redis session established securely.',
      });
      const fallback = getRoleHomePath(loggedUser.role);
      const target =
        loggedUser.role === 'CUSTOMER' && requestedFrom?.startsWith('/customer')
          ? requestedFrom
          : fallback;
      navigate(target, { replace: true });
    } catch (err) {
      setServerError(extractApiError(err).message);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#F5F6F8] dark:bg-[#0B0F17] lg:grid-cols-12">
      {/* Left Brand Panel: Midnight Slate (#131B2E) contrasted with Carbon Charcoal (#0B0F17) form side */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#111827] p-10 text-white dark:border-r dark:border-[#1E293B] dark:bg-[#131B2E] lg:col-span-5 lg:flex">
        <div
          className="pointer-events-none absolute -top-24 -left-24 hidden h-80 w-80 rounded-full opacity-20 blur-3xl dark:block"
          style={{ background: '#3B82F6' }}
        />
        <BrandLogo variant="light" showTagline />
        <div className="relative">
          <p className="font-mono text-xs font-semibold tracking-wider text-[#93C5FD] uppercase dark:text-[#818CF8]">
            Policyholder Portal
          </p>
          <h1 className="mt-3 font-display text-3xl leading-snug font-bold text-[#F8FAFC]">
            <FollowText text="Track your motor claims with real-time stage clarity." radius={170} maxShift={4} maxRotate={5} />
          </h1>
          <p className="mt-4 text-base leading-relaxed text-white/75 dark:text-[#94A3B8]">
            Sign in with your InsureFlow customer credentials to submit new claims, upload evidence to private cloud storage, and monitor settlement status.
          </p>
        </div>
        <p className="relative text-sm text-white/60 dark:text-[#64748B]">
          Protected by server-side Redis HTTP sessions & BCrypt verification.
        </p>
      </div>

      {/* Form Panel */}
      <div className="relative flex items-center justify-center px-4 py-12 sm:px-6 lg:col-span-7">
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <ThemeToggle />
        </div>

        <div className="insure-card w-full max-w-md rounded-2xl p-8">
          <div className="lg:hidden">
            <BrandLogo showTagline />
          </div>

          <h2 className="mt-6 font-display text-2xl font-bold text-[#111827] lg:mt-0 dark:text-white">
            Customer Sign In
          </h2>
          <p className="mt-1.5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            Access your policies, claims, and document uploads.
          </p>

          {serverError && (
            <div className="mt-5 rounded-xl border border-[#D94F55]/30 bg-[#D94F55]/8 px-4 py-3 text-sm text-[#D94F55]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label className="block text-sm font-semibold text-[#111827] dark:text-[#E5E7EB]">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#6B7280]" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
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
                  autoComplete="current-password"
                  placeholder="Enter your password"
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
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2045E8] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1838c8] disabled:opacity-60 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In to Customer Portal'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 flex flex-col gap-2 border-t border-[#E5E7EB] pt-5 text-center text-sm text-[#4B5563] dark:border-[#1E2636] dark:text-[#9CA3AF]">
            <p>
              New to InsureFlow?{' '}
              <Link to="/register" className="font-semibold text-[#2045E8] hover:underline dark:text-[#60A5FA]">
                Create a Customer Account
              </Link>
            </p>
            <p>
              Review Officer or Administrator?{' '}
              <Link to="/officer/login" className="font-semibold text-[#111827] hover:underline dark:text-white">
                Go to Officer Portal Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
