import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { getRoleHomePath, useAuth } from '../context/AuthContext';
import { FullPageLoader } from '../components/LoadingSkeleton';
import type { UserRole } from '../types/api';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  loginPath?: string;
}

export function ProtectedRoute({
  allowedRoles,
  loginPath = '/login',
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <FullPageLoader message="Verifying session..." />;
  }

  if (!user) {
    return <Navigate to={loginPath} replace state={{ from: location.pathname }} />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F6F8] px-6 dark:bg-[#090B10]">
        <div className="insure-card max-w-md rounded-2xl p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#D94F55]/10 text-[#D94F55]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-[#111827] dark:text-white">
            Access Restricted (403)
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            Your active account role (<span className="font-semibold text-[#111827] dark:text-white">{user.role}</span>)
            does not have permission to open this portal route.
          </p>
          <Link
            to={getRoleHomePath(user.role)}
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#2045E8] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1838c8]"
          >
            Return to Your Portal
          </Link>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
