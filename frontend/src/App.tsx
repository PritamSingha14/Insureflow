import { Navigate, Route, Routes, Link } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FilePlus2,
  FileSearch,
  FileText,
  History,
  LayoutDashboard,
  Shield,
  ShieldCheck,
  User,
  UserCog,
} from 'lucide-react';
import { PortalLayout, type NavItem } from './layouts/PortalLayout';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { LandingPage } from './pages/public/LandingPage';
import { CustomerLoginPage } from './pages/public/CustomerLoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { OfficerLoginPage } from './pages/public/OfficerLoginPage';
import { ProfilePage } from './pages/shared/ProfilePage';
import { CustomerOverviewPage } from './pages/customer/CustomerOverviewPage';
import { MyPoliciesPage } from './pages/customer/MyPoliciesPage';
import { SubmitClaimPage } from './pages/customer/SubmitClaimPage';
import { MyClaimsPage } from './pages/customer/MyClaimsPage';
import { ClaimTrackingPage } from './pages/customer/ClaimTrackingPage';
import { OfficerDashboardPage } from './pages/officer/OfficerDashboardPage';
import { OfficerQueuePage } from './pages/officer/OfficerQueuePage';
import { ClaimReviewWorkspacePage } from './pages/officer/ClaimReviewWorkspacePage';
import { OfficerPaymentsPage } from './pages/officer/OfficerPaymentsPage';
import { OfficerHistoryPage } from './pages/officer/OfficerHistoryPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminOfficersPage } from './pages/admin/AdminOfficersPage';
import { AdminPoliciesPage } from './pages/admin/AdminPoliciesPage';

const CUSTOMER_NAV: NavItem[] = [
  { label: 'Overview', to: '/customer/overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'My Policies', to: '/customer/policies', icon: <Shield className="h-4 w-4" /> },
  { label: 'Submit Claim', to: '/customer/submit-claim', icon: <FilePlus2 className="h-4 w-4" /> },
  { label: 'My Claims', to: '/customer/claims', icon: <FileText className="h-4 w-4" /> },
  { label: 'Claim Tracking', to: '/customer/tracking', icon: <Activity className="h-4 w-4" /> },
  { label: 'Profile', to: '/customer/profile', icon: <User className="h-4 w-4" /> },
];

const OFFICER_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/officer/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Claim Queue', to: '/officer/queue', icon: <ClipboardList className="h-4 w-4" /> },
  {
    label: 'Policy Verification',
    to: '/officer/policy-verification',
    icon: <ShieldCheck className="h-4 w-4" />,
  },
  { label: 'Document Review', to: '/officer/document-review', icon: <FileSearch className="h-4 w-4" /> },
  {
    label: 'Approval Decisions',
    to: '/officer/approval-decisions',
    icon: <CheckCircle2 className="h-4 w-4" />,
  },
  { label: 'Payment Processing', to: '/officer/payments', icon: <CreditCard className="h-4 w-4" /> },
  { label: 'Review History', to: '/officer/history', icon: <History className="h-4 w-4" /> },
  { label: 'Profile', to: '/officer/profile', icon: <User className="h-4 w-4" /> },
];

const ADMIN_NAV: NavItem[] = [
  { label: 'Admin Dashboard', to: '/admin/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Officer Management', to: '/admin/officers', icon: <UserCog className="h-4 w-4" /> },
  { label: 'Policy Management', to: '/admin/policies', icon: <Shield className="h-4 w-4" /> },
  { label: 'Officer Workspace', to: '/officer/dashboard', icon: <ClipboardList className="h-4 w-4" /> },
  { label: 'Profile', to: '/admin/profile', icon: <User className="h-4 w-4" /> },
];

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8F6] px-6 text-center">
      <p className="font-mono text-sm font-bold text-[#0F9F91]">404</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-[#101D33]">
        Page not found
      </h1>
      <p className="mt-1 text-sm text-[#526174]">
        The requested InsureFlow route does not exist.
      </p>
      <Link
        to="/"
        className="mt-5 rounded-xl bg-[#101D33] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#172A46]"
      >
        Return Home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<CustomerLoginPage />} />
      <Route path="/signin" element={<Navigate to="/login" replace />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/signup" element={<Navigate to="/register" replace />} />
      <Route path="/officer/login" element={<OfficerLoginPage />} />

      {/* Direct shortcut URLs are protected so unauthenticated visitors go straight to login */}
      <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} loginPath="/login" />}>
        <Route path="/file-claim" element={<Navigate to="/customer/submit-claim" replace />} />
        <Route path="/submit-claim" element={<Navigate to="/customer/submit-claim" replace />} />
        <Route path="/track" element={<Navigate to="/customer/tracking" replace />} />
        <Route path="/tracking" element={<Navigate to="/customer/tracking" replace />} />
        <Route path="/claims" element={<Navigate to="/customer/claims" replace />} />
        <Route path="/policies" element={<Navigate to="/customer/policies" replace />} />
        <Route path="/portal" element={<Navigate to="/customer/overview" replace />} />
        <Route path="/dashboard" element={<Navigate to="/customer/overview" replace />} />
      </Route>

      {/* Customer Portal */}
      <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} loginPath="/login" />}>
        <Route
          path="/customer"
          element={
            <PortalLayout
              portalTitle="Customer Portal"
              navItems={CUSTOMER_NAV}
              profilePath="/customer/profile"
            />
          }
        >
          <Route index element={<Navigate to="/customer/overview" replace />} />
          <Route path="overview" element={<CustomerOverviewPage />} />
          <Route path="policies" element={<MyPoliciesPage />} />
          <Route path="submit-claim" element={<SubmitClaimPage />} />
          <Route path="claims" element={<MyClaimsPage />} />
          <Route path="tracking" element={<ClaimTrackingPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Review Officer Portal (Admins may also open officer review routes) */}
      <Route
        element={
          <ProtectedRoute
            allowedRoles={['REVIEW_OFFICER', 'ADMIN']}
            loginPath="/officer/login"
          />
        }
      >
        <Route
          path="/officer"
          element={
            <PortalLayout
              portalTitle="Review Officer Portal"
              navItems={OFFICER_NAV}
              profilePath="/officer/profile"
            />
          }
        >
          <Route index element={<Navigate to="/officer/dashboard" replace />} />
          <Route path="dashboard" element={<OfficerDashboardPage />} />
          <Route
            path="queue"
            element={
              <OfficerQueuePage
                initialStageFilter="ALL"
                pageTitle="Pending Claims Queue"
                pageDescription="Active claims awaiting policy, document, or final approval review."
              />
            }
          />
          <Route
            path="policy-verification"
            element={
              <OfficerQueuePage
                initialStageFilter="POLICY"
                pageTitle="Policy Verification Queue"
                pageDescription="Claims pending Stage 1 policy ownership and coverage verification."
              />
            }
          />
          <Route
            path="document-review"
            element={
              <OfficerQueuePage
                initialStageFilter="DOCUMENTS"
                pageTitle="Document Review Queue"
                pageDescription="Claims with uploaded S3 evidence awaiting verification or additional documents."
              />
            }
          />
          <Route
            path="approval-decisions"
            element={
              <OfficerQueuePage
                initialStageFilter="APPROVAL"
                pageTitle="Approval Decisions Queue"
                pageDescription="Verified claims ready for final approved payout determination."
              />
            }
          />
          <Route path="claims/:claimId" element={<ClaimReviewWorkspacePage />} />
          <Route path="payments" element={<OfficerPaymentsPage />} />
          <Route path="history" element={<OfficerHistoryPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Admin Portal */}
      <Route
        element={<ProtectedRoute allowedRoles={['ADMIN']} loginPath="/officer/login" />}
      >
        <Route
          path="/admin"
          element={
            <PortalLayout
              portalTitle="Administrator Portal"
              navItems={ADMIN_NAV}
              profilePath="/admin/profile"
            />
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="officers" element={<AdminOfficersPage />} />
          <Route path="policies" element={<AdminPoliciesPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
