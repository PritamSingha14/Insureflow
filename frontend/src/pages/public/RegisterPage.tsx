import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Lock, Mail, Phone, User } from 'lucide-react';
import { z } from 'zod';
import { BrandLogo } from '../../components/BrandLogo';
import { FollowText } from '../../components/FollowText';
import { ThemeToggle } from '../../components/ThemeToggle';
import { FullPageLoader } from '../../components/LoadingSkeleton';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../api/axiosClient';
import { registerSchema } from '../../schemas/validation';

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { user, isLoading, register: registerCustomer } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  if (isLoading) {
    return <FullPageLoader message="Checking existing session..." />;
  }

  if (user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerCustomer(values);
      showToast({
        variant: 'success',
        title: 'Registration complete',
        description: 'Your customer account is active. Please sign in to continue.',
      });
      navigate('/login');
    } catch (err) {
      const apiErr = extractApiError(err);
      setServerError(apiErr.message);
      if (apiErr.validationErrors) {
        Object.entries(apiErr.validationErrors).forEach(([field, msg]) => {
          if (
            field === 'fullName' ||
            field === 'email' ||
            field === 'phoneNumber' ||
            field === 'password'
          ) {
            setError(field, { message: msg });
          }
        });
      }
    }
  };

  return (
    <div className="grid min-h-screen bg-[#F5F6F8] dark:bg-[#0B0F17] lg:grid-cols-12">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#111827] p-10 text-white dark:border-r dark:border-[#1E293B] dark:bg-[#131B2E] lg:col-span-5 lg:flex">
        <div
          className="pointer-events-none absolute -top-24 -left-24 hidden h-80 w-80 rounded-full opacity-20 blur-3xl dark:block"
          style={{ background: '#3B82F6' }}
        />
        <BrandLogo variant="light" showTagline />
        <div className="relative">
          <p className="font-mono text-xs font-semibold tracking-wider text-[#93C5FD] uppercase dark:text-[#818CF8]">
            Customer Onboarding
          </p>
          <h1 className="mt-3 font-display text-3xl leading-snug font-bold text-[#F8FAFC]">
            <FollowText text="Create your InsureFlow customer profile." radius={170} maxShift={4} maxRotate={5} />
          </h1>
          <p className="mt-4 text-base leading-relaxed text-white/75 dark:text-[#94A3B8]">
            Register with the same email associated with your vehicle insurance policies to file claims, submit supporting documents, and follow every approval step.
          </p>
        </div>
        <p className="relative text-sm text-white/60 dark:text-[#64748B]">
          Only Customer accounts can register publicly. Officers are provisioned by an Admin.
        </p>
      </div>

      <div className="relative flex items-center justify-center px-4 py-12 sm:px-6 lg:col-span-7">
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <ThemeToggle />
        </div>

        <div className="insure-card w-full max-w-md rounded-2xl p-8">
          <div className="lg:hidden">
            <BrandLogo showTagline />
          </div>

          <h2 className="mt-6 font-display text-2xl font-bold text-[#111827] lg:mt-0 dark:text-white">
            Create Customer Account
          </h2>
          <p className="mt-1.5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            Fill in your details below to register, then sign in with your password.
          </p>

          {serverError && (
            <div className="mt-5 rounded-xl border border-[#D94F55]/30 bg-[#D94F55]/8 px-4 py-3 text-sm text-[#D94F55]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label className="block text-sm font-semibold text-[#111827] dark:text-[#E5E7EB]">
                Full Name
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#6B7280]" />
                <input
                  type="text"
                  placeholder="Aarav Mehta"
                  {...register('fullName')}
                  className="w-full rounded-xl border border-[#D1D5DB] bg-white py-2.5 pr-4 pl-10 text-sm text-[#111827] focus:border-[#2045E8] focus:outline-none"
                />
              </div>
              {errors.fullName && (
                <p className="mt-1 text-xs text-[#D94F55]">{errors.fullName.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#111827] dark:text-[#E5E7EB]">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#6B7280]" />
                <input
                  type="email"
                  placeholder="aarav@example.com"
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
                Phone Number
              </label>
              <div className="relative mt-1.5">
                <Phone className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#6B7280]" />
                <input
                  type="tel"
                  placeholder="+919876543210"
                  {...register('phoneNumber')}
                  className="w-full rounded-xl border border-[#D1D5DB] bg-white py-2.5 pr-4 pl-10 text-sm text-[#111827] focus:border-[#2045E8] focus:outline-none"
                />
              </div>
              {errors.phoneNumber && (
                <p className="mt-1 text-xs text-[#D94F55]">
                  {errors.phoneNumber.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#111827] dark:text-[#E5E7EB]">
                Password (minimum 8 characters)
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-[#6B7280]" />
                <input
                  type="password"
                  placeholder="Minimum 8 characters"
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
              {isSubmitting ? 'Creating account...' : 'Create Customer Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 border-t border-[#E5E7EB] pt-5 text-center text-sm text-[#4B5563] dark:border-[#1E2636] dark:text-[#9CA3AF]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#2045E8] hover:underline dark:text-[#60A5FA]">
              Sign In Here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
