// TypeScript definitions matching the exact InsureFlow backend Java DTOs and enums.

export type UserRole = 'CUSTOMER' | 'REVIEW_OFFICER' | 'ADMIN';

export type PolicyType =
  | 'COMPREHENSIVE_VEHICLE'
  | 'THIRD_PARTY_VEHICLE'
  | 'ZERO_DEPRECIATION_VEHICLE';

export type PolicyStatus = 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'CANCELLED';

export type IncidentType =
  | 'ACCIDENT'
  | 'THEFT'
  | 'FIRE'
  | 'NATURAL_CALAMITY'
  | 'THIRD_PARTY_DAMAGE';

export type OverallStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'IN_REVIEW'
  | 'MORE_INFO_REQUIRED'
  | 'APPROVED'
  | 'REJECTED'
  | 'PAYMENT_PENDING'
  | 'SETTLED';

export type PolicyStageStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export type DocumentStageStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'MORE_DOCUMENTS_REQUIRED'
  | 'REJECTED';

export type ApprovalStageStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';

export type PaymentStageStatus = 'LOCKED' | 'READY' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export type PaymentStatus = 'READY' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export type ClaimStage = 'POLICY' | 'DOCUMENT' | 'APPROVAL' | 'PAYMENT';

export type DocumentType =
  | 'ACCIDENT_PHOTO'
  | 'DRIVING_LICENSE'
  | 'VEHICLE_RC'
  | 'REPAIR_ESTIMATE'
  | 'POLICE_FIR'
  | 'OTHER';

export type VerificationStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'MORE_DOCUMENTS_REQUIRED'
  | 'REJECTED';

export type ReviewStage =
  | 'POLICY_VERIFICATION'
  | 'DOCUMENT_VERIFICATION'
  | 'FINAL_APPROVAL';

export type ReviewDecisionType =
  | 'VERIFIED'
  | 'MORE_DOCUMENTS_REQUIRED'
  | 'APPROVED'
  | 'REJECTED';

export type AssignmentStatus = 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';

// Standard JSON error structure returned by microservices and API Gateway
export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  errorCode: string;
  message: string;
  path: string;
  validationErrors?: Record<string, string>;
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

// --- User & Auth DTOs ---

export interface OfficerResponse {
  officerId: string;
  userId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  employeeCode: string;
  department: string;
  designation: string;
  enabled: boolean;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface UserResponse {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  role: UserRole;
  enabled: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  updatedAt: string;
  officerProfile?: OfficerResponse | null;
}

export interface AuthResponse {
  message: string;
  user: UserResponse;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  phoneNumber: string;
}

export interface CreateOfficerRequest {
  fullName: string;
  email: string;
  phoneNumber: string;
  initialPassword: string;
  employeeCode: string;
  department: string;
  designation: string;
}

export interface SystemSummaryResponse {
  platformName: string;
  totalUsers: number;
  totalCustomers: number;
  totalOfficers: number;
  activeOfficers: number;
  totalAdmins: number;
}

// --- Policy DTOs ---

export interface PolicyResponse {
  id: string;
  policyNumber: string;
  customerId: string;
  policyType: PolicyType;
  vehicleRegistrationNumber: string;
  vehicleModel: string;
  startDate: string;
  expiryDate: string;
  coverageAmount: number;
  usedCoverageAmount: number;
  availableCoverageAmount: number;
  status: PolicyStatus;
  restrictions?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PolicyEligibilityResponse {
  policyId: string;
  policyNumber: string;
  customerId: string;
  eligible: boolean;
  reasonCode: string;
  message: string;
  totalCoverage: number;
  usedCoverage: number;
  availableCoverage: number;
}

export interface CreatePolicyRequest {
  policyNumber: string;
  customerId: string;
  policyType: PolicyType;
  vehicleRegistrationNumber: string;
  vehicleModel: string;
  startDate: string;
  expiryDate: string;
  coverageAmount: number;
  restrictions?: string;
}

// --- Claim DTOs ---

export interface CreateClaimRequest {
  policyId: string;
  incidentDate: string;
  incidentType: IncidentType;
  incidentDescription: string;
  requestedAmount: number;
  draft: boolean;
}

export interface ClaimResponse {
  id: string;
  claimNumber: string;
  customerId: string;
  policyId: string;
  incidentDate: string;
  incidentType: IncidentType;
  incidentDescription: string;
  requestedAmount: number;
  approvedAmount: number | null;
  overallStatus: OverallStatus;
  policyStatus: PolicyStageStatus;
  documentStatus: DocumentStageStatus;
  approvalStatus: ApprovalStageStatus;
  paymentStatus: PaymentStageStatus;
  policyRemarks?: string | null;
  documentRemarks?: string | null;
  approvalRemarks?: string | null;
  paymentReference?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ClaimTrackingResponse {
  claimNumber: string;
  overallStatus: OverallStatus;
  requestedAmount: number;
  approvedAmount: number | null;
  stages: {
    policyVerification: {
      status: string;
      remarks?: string | null;
    };
    documentVerification: {
      status: string;
      remarks?: string | null;
    };
    approval: {
      status: string;
      remarks?: string | null;
    };
    payment: {
      status: string;
      paymentReference?: string | null;
    };
  };
}

export interface ClaimStatusHistoryResponse {
  id: string;
  claimId: string;
  stage: ClaimStage;
  oldStatus: string;
  newStatus: string;
  changedBy: string;
  remarks?: string | null;
  createdAt: string;
}

// --- Document DTOs ---

export interface DocumentResponse {
  id: string;
  claimId: string;
  customerId: string;
  documentType: DocumentType;
  originalFileName: string;
  contentType: string;
  s3Bucket: string;
  s3ObjectKey: string;
  fileSize: number;
  checksum: string;
  verificationStatus: VerificationStatus;
  uploadedAt: string;
  updatedAt: string;
}

export interface DocumentDownloadResponse {
  documentId: string;
  fileName: string;
  downloadUrl: string;
  expiresAt: string;
}

// --- Review DTOs ---

export interface OfficerDashboardDto {
  pendingClaimsCount: number;
  policyPendingCount: number;
  documentPendingCount: number;
  approvalPendingCount: number;
  servedFromCache: boolean;
}

export interface ReviewAssignmentResponse {
  id: string;
  claimId: string;
  officerId: string;
  assignmentStatus: AssignmentStatus;
  assignedAt: string;
  updatedAt: string;
}

export interface PaymentAttemptResponse {
  id: string;
  attemptNumber: number;
  status: PaymentStatus;
  failureReason?: string | null;
  attemptedAt: string;
}

export interface PaymentResponse {
  id: string;
  paymentReference: string;
  claimId: string;
  claimNumber: string;
  customerId: string;
  approvedAmount: number;
  currency: string;
  paymentStatus: PaymentStatus;
  claimSyncPending: boolean;
  createdAt: string;
  processedAt?: string | null;
  attempts: PaymentAttemptResponse[];
}

export interface ReviewDecisionResponse {
  id: string;
  claimId: string;
  officerId: string;
  stage: ReviewStage;
  decision: ReviewDecisionType;
  remarks?: string | null;
  approvedAmount?: number | null;
  paymentInitiationPending: boolean;
  payment?: PaymentResponse | null;
  createdAt: string;
}

export interface ReviewAggregationResponse {
  claim: ClaimResponse;
  policy: PolicyResponse;
  documents: DocumentResponse[];
  reviewHistory: ReviewDecisionResponse[];
  assignment?: ReviewAssignmentResponse | null;
}

export interface PolicyReviewRequest {
  decision: 'VERIFIED' | 'REJECTED';
  remarks?: string;
}

export interface DocumentReviewRequest {
  decision: 'VERIFIED' | 'MORE_DOCUMENTS_REQUIRED' | 'REJECTED';
  remarks?: string;
}

export interface ApprovalDecisionRequest {
  decision: 'APPROVED' | 'REJECTED';
  approvedAmount?: number;
  remarks?: string;
}

export interface ProcessPaymentRequest {
  simulateFailure: boolean;
  failureReason?: string;
}
