import { useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Menu, ShieldAlert, X } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatEnumLabel } from '../utils/format';

export interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
}

interface PortalLayoutProps {
  portalTitle: string;
  navItems: NavItem[];
  profilePath: string;
}

export function PortalLayout({
  portalTitle,
  navItems,
  profilePath,
}: PortalLayoutProps) {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    showToast({
      variant: 'info',
      title: 'Signed out',
      description: 'Your server session has been closed securely.',
    });
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#111827] text-white dark:bg-[#05070B]">
      <div className="border-b border-white/10 px-5 py-5">
        <BrandLogo variant="light" showTagline to="/" />
        <p className="mt-3 inline-flex items-center rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-[#93C5FD] uppercase">
          {portalTitle}
        </p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#2045E8] text-white shadow-sm'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 rounded-xl bg-white/8 p-3">
          <p className="truncate text-sm font-semibold text-white">{user?.fullName}</p>
          <p className="truncate text-xs text-white/65">{user?.email}</p>
          <p className="mt-1.5 inline-block rounded bg-[#2045E8]/30 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#93C5FD] uppercase">
            {formatEnumLabel(user?.role)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-white/85 transition hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F6F8] text-[#111827] dark:bg-[#090B10] dark:text-[#F3F4F6]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#111827]/65"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-68 max-w-[82vw]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 z-20 rounded-lg bg-[#1E293B] p-1.5 text-white"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E5E7EB] bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8 dark:border-[#1E2636] dark:bg-[#090B10]/95">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#D1D5DB] p-2 text-[#111827] hover:bg-[#F3F4F6] lg:hidden dark:border-[#2A3447] dark:text-white dark:hover:bg-[#141923]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden text-sm font-medium text-[#4B5563] sm:block dark:text-[#9CA3AF]">
              InsureFlow Digital Vehicle Claim Workspace
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <ThemeToggle compact />
            <span className="hidden rounded-full border border-[#E5E7EB] bg-[#F5F6F8] px-3 py-1 font-mono text-xs text-[#4B5563] sm:inline-block dark:border-[#2A3447] dark:bg-[#141923] dark:text-[#D1D5DB]">
              ID: {user?.id}
            </span>
            <button
              type="button"
              onClick={() => navigate(profilePath)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#111827] text-xs font-bold text-white transition hover:bg-[#2045E8] dark:bg-[#2045E8]"
              title="Open Profile"
            >
              {user?.fullName?.slice(0, 2).toUpperCase() || 'IF'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] transition hover:bg-[#F3F4F6] dark:border-[#2A3447] dark:bg-[#141923] dark:text-white dark:hover:bg-[#1E2636]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </header>

        {user?.mustChangePassword && (
          <div className="border-b border-[#D69A36]/30 bg-[#D69A36]/12 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-sm font-medium text-[#7A500D] dark:text-[#FCD34D]">
              <span className="inline-flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#D69A36]" />
                Security notice: This account was provisioned with an initial password. Please update it in your Profile settings.
              </span>
              <button
                type="button"
                onClick={() => navigate(profilePath)}
                className="rounded-md bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
              >
                Change Password
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
