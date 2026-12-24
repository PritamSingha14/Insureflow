# InsureFlow — Frontend API Integration Specification

Verified directly against the backend Spring Boot microservice controllers, DTOs, security configurations, and API Gateway routes.

- **Single Entry Point (API Gateway)**: `http://localhost:8080`
- **Authentication Mechanism**: Server-side HTTP session backed by Redis (`INSUREFLOW_SESSION` HttpOnly cookie, `SameSite=Lax`). No JWT or `localStorage` tokens are used.
- **CORS Policy** (`api-gateway/src/main/resources/application.yml`):
  - Allowed origins: `http://localhost:5173`, `http://localhost:3000`
  - Allowed credentials: `true` (`withCredentials: true` required on all Axios requests)
  - Allowed methods: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS`
- **CSRF**: Disabled across services (`SecurityConfig` uses `SameSite=Lax` + `HttpOnly` session cookies behind the Gateway).
- **Standard Error JSON Structure**:
```json
{
  "timestamp": "2026-12-11T03:30:00Z",
  "status": 400,
  "errorCode": "VALIDATION_ERROR",
  "message": "Human-readable message",
  "path": "/api/claims",
  "validationErrors": {
    "fieldName": "Field validation message"
  }
}
```

---

## 1. Authentication & User Service (`/api/auth/**`, `/api/users/**`, `/api/admin/**`)

### 1.1 Register Customer
- **URL**: `POST /api/auth/register`
- **Auth Required**: No (Public)
- **Headers**: `Content-Type: application/json`
- **Request Body** (`RegisterRequest`):
  - `fullName` (`string`, required, 2–120 chars)
  - `email` (`string`, required, valid email)
  - `phoneNumber` (`string`, required, 7–25 chars)
  - `password` (`string`, required, 8–100 chars)
- **Response (`201 Created`)**: `AuthResponse` `{ message, user: UserResponse }`

### 1.2 Login
- **URL**: `POST /api/auth/login`
- **Auth Required**: No (Public)
- **Headers**: `Content-Type: application/json`
- **Request Body** (`LoginRequest`):
  - `email` (`string`, required)
  - `password` (`string`, required)
- **Response (`200 OK`)**: `AuthResponse` `{ message, user: UserResponse }` + sets `INSUREFLOW_SESSION` HttpOnly cookie.

### 1.3 Logout
- **URL**: `POST /api/auth/logout`
- **Auth Required**: Authenticated (any role; invalidates Redis session & clears cookie)
- **Response (`200 OK`)**: `{ "message": "Logged out successfully." }`

### 1.4 Change Password
- **URL**: `POST /api/auth/change-password`
- **Auth Required**: Yes (any authenticated user; required when `mustChangePassword === true`)
- **Request Body** (`ChangePasswordRequest`): `{ currentPassword, newPassword }` (8–100 chars)
- **Response (`200 OK`)**: `{ "message": "Password updated successfully." }`

### 1.5 Current User Profile (Session Restore)
- **URL**: `GET /api/users/me`
- **Auth Required**: Yes (`CUSTOMER`, `REVIEW_OFFICER`, `ADMIN`)
- **Response (`200 OK`)**: `UserResponse` (`id`, `fullName`, `email`, `phoneNumber`, `role`, `enabled`, `mustChangePassword`, `createdAt`, `updatedAt`, `officerProfile`)

### 1.6 Update Own Profile
- **URL**: `PUT /api/users/me`
- **Auth Required**: Yes (`CUSTOMER`, `REVIEW_OFFICER`, `ADMIN`)
- **Request Body** (`UpdateProfileRequest`): `{ fullName, phoneNumber }`
- **Response (`200 OK`)**: Updated `UserResponse`

### 1.7 Admin — Officers & System Summary
- `POST /api/admin/officers` (`ADMIN`) — Body: `{ fullName, email, phoneNumber, initialPassword, employeeCode, department, designation }` -> `201 Created` `OfficerResponse`
- `GET /api/admin/officers?page=0&size=20&sortBy=createdAt&sortDir=desc` (`ADMIN`) -> `PagedResponse<OfficerResponse>`
- `GET /api/admin/officers/{officerId}` (`ADMIN`) -> `OfficerResponse`
- `PATCH /api/admin/officers/{officerId}/status` (`ADMIN`) — Body: `{ enabled: boolean }` -> `OfficerResponse`
- `GET /api/admin/system/summary` (`ADMIN`) -> `SystemSummaryResponse` (`platformName`, `totalUsers`, `totalCustomers`, `totalOfficers`, `activeOfficers`, `totalAdmins`)

---

## 2. Policy Service (`/api/policies/**`, `/api/admin/policies/**`)

- `GET /api/policies/{policyId}` (`CUSTOMER` owner, `REVIEW_OFFICER`, `ADMIN`) -> `PolicyResponse`
- `GET /api/policies/customer/{customerId}?page=0&size=20` (`CUSTOMER` own ID only, `REVIEW_OFFICER`, `ADMIN`) -> `PagedResponse<PolicyResponse>`
- `GET /api/policies/{policyId}/eligibility?incidentDate=YYYY-MM-DD&incidentType=ACCIDENT&requestedAmount=60000` (optional `customerId` for officer/admin) -> `PolicyEligibilityResponse`
- `POST /api/policies` (`ADMIN`) — Body: `{ policyNumber, customerId, policyType, vehicleRegistrationNumber, vehicleModel, startDate, expiryDate, coverageAmount, restrictions? }` -> `201 Created` `PolicyResponse`
- `GET /api/admin/policies?page=0&size=20` (`ADMIN`) -> `PagedResponse<PolicyResponse>`
- `PATCH /api/admin/policies/{policyId}/status` (`ADMIN`) — Body: `{ status: "ACTIVE" | "EXPIRED" | "SUSPENDED" | "CANCELLED" }` -> `PolicyResponse`

---

## 3. Claim Service (`/api/claims/**`)

- `POST /api/claims` (`CUSTOMER`) — Body: `{ policyId, incidentDate, incidentType, incidentDescription, requestedAmount, draft }` -> `201 Created` `ClaimResponse`
- `POST /api/claims/{claimId}/submit` (`CUSTOMER` owner of draft claim) -> `200 OK` `ClaimResponse`
- `GET /api/claims/{claimId}` (`CUSTOMER` owner, `REVIEW_OFFICER`, `ADMIN`; accepts ID or claim number) -> `ClaimResponse`
- `GET /api/claims/customer/{customerId}?page=0&size=20` (`CUSTOMER` own ID only, `REVIEW_OFFICER`, `ADMIN`) -> `PagedResponse<ClaimResponse>`
- `GET /api/claims/{claimId}/tracking` (`CUSTOMER` owner, `REVIEW_OFFICER`, `ADMIN`) -> `ClaimTrackingResponse` (`claimNumber`, `overallStatus`, `requestedAmount`, `approvedAmount`, `stages: { policyVerification, documentVerification, approval, payment }`)
- `GET /api/claims/{claimId}/history` (`CUSTOMER` owner, `REVIEW_OFFICER`, `ADMIN`) -> `ClaimStatusHistoryResponse[]`
- `GET /api/claims/officer/pending?page=0&size=20` (`REVIEW_OFFICER`, `ADMIN`) -> `PagedResponse<ClaimResponse>`
- `GET /api/claims/officer/dashboard` (`REVIEW_OFFICER`, `ADMIN`) -> `OfficerDashboardSummaryResponse`

---

## 4. Document Service (`/api/documents/**`)

- `POST /api/documents/claim/{claimId}?documentType={DocumentType}` (`CUSTOMER` owner; `claimId` accepts claim UUID or claim number)
  - **Headers**: `multipart/form-data` (let browser set boundary automatically)
  - **Form Part**: `files` (multiple files supported; allowed `.jpg`, `.jpeg`, `.png`, `.pdf`, max `10 MB`)
  - `DocumentType`: `ACCIDENT_PHOTO | DRIVING_LICENSE | VEHICLE_RC | REPAIR_ESTIMATE | POLICE_FIR | OTHER`
  - **Response (`201 Created`)**: `DocumentResponse[]`
- `GET /api/documents/claim/{claimId}` (`CUSTOMER` owner, `REVIEW_OFFICER`, `ADMIN`) -> `DocumentResponse[]`
- `GET /api/documents/{documentId}` (`CUSTOMER` owner, `REVIEW_OFFICER`, `ADMIN`) -> `DocumentResponse`
- `GET /api/documents/{documentId}/download` (`CUSTOMER` owner, `REVIEW_OFFICER`, `ADMIN`) -> `DocumentDownloadResponse` (`documentId`, `fileName`, `downloadUrl` S3 pre-signed URL, `expiresAt`)
- `DELETE /api/documents/{documentId}` (`CUSTOMER` owner) -> `{ message }`

---

## 5. Review Service (`/api/reviews/**`)

All routes require `REVIEW_OFFICER` or `ADMIN`:

- `GET /api/reviews/dashboard` -> `OfficerDashboardDto` (`pendingClaimsCount`, `policyPendingCount`, `documentPendingCount`, `approvalPendingCount`, `servedFromCache`)
- `GET /api/reviews/pending?page=0&size=20` -> `PagedResponse<ClaimDto>` (returns active review statuses: `SUBMITTED`, `IN_REVIEW`, `MORE_INFO_REQUIRED`)
- `GET /api/reviews/{claimId}` -> `ReviewAggregationResponse` (`claim`, `policy`, `documents`, `reviewHistory`, `assignment`; accepts claim ID or claim number)
- `POST /api/reviews/{claimId}/policy` — Body: `{ decision: "VERIFIED" | "REJECTED", remarks }` -> `ReviewDecisionResponse`
- `POST /api/reviews/{claimId}/documents` — Body: `{ decision: "VERIFIED" | "MORE_DOCUMENTS_REQUIRED" | "REJECTED", remarks }` -> `ReviewDecisionResponse`
- `POST /api/reviews/{claimId}/approval` — Body: `{ decision: "APPROVED" | "REJECTED", approvedAmount?, remarks? }` -> `ReviewDecisionResponse`
- `POST /api/reviews/{claimId}/retry-payment-initiation` -> `ReviewDecisionResponse`
- `GET /api/reviews/{claimId}/history` -> `ReviewDecisionResponse[]`
- `GET /api/reviews/assignments` -> `ReviewAssignmentResponse[]` (logged-in officer's assignments)
- `POST /api/reviews/{claimId}/assign` — Body: `{ officerId? }` -> `ReviewAssignmentResponse`

---

## 6. Payment Service (`/api/payments/**`)

- `GET /api/payments/claim/{claimId}` (`CUSTOMER` owner, `REVIEW_OFFICER`, `ADMIN`) -> `PaymentResponse` (includes `attempts`)
- `GET /api/payments/{paymentId}` (`CUSTOMER` owner, `REVIEW_OFFICER`, `ADMIN`) -> `PaymentResponse`
- `POST /api/payments/{paymentId}/process` (`REVIEW_OFFICER`, `ADMIN`) — Optional Body: `{ simulateFailure: boolean, failureReason?: string }` -> `PaymentResponse`
- `POST /api/payments/{paymentId}/retry` (`REVIEW_OFFICER`, `ADMIN`) — Optional Body: `{ simulateFailure: boolean, failureReason?: string }` -> `PaymentResponse`

---

## 7. Unsupported / Not Exposed Backend Endpoints (Documented Explicitly)

1. **No global `GET /api/payments` list endpoint**: Payments are fetched per claim (`GET /api/payments/claim/{claimId}`) or by payment ID (`GET /api/payments/{paymentId}`). Customer Payment History aggregates payments across the customer's approved/settled claims; Officer Payment Processing supports direct claim/payment lookup plus quick links from officer assignments (`GET /api/reviews/assignments`) and session-approved claims.
2. **No global `GET /api/claims` (all historical claims including SETTLED/REJECTED) for officers**: `GET /api/reviews/pending` returns active review claims (`SUBMITTED`, `IN_REVIEW`, `MORE_INFO_REQUIRED`). Settled/Approved/Rejected claims remain accessible via `GET /api/reviews/assignments`, `GET /api/reviews/{claimId}`, and `GET /api/reviews/{claimId}/history`.
3. **No `PUT /api/admin/policies/{policyId}` full policy editor**: Admin can create policies (`POST /api/policies`) and update policy status (`PATCH /api/admin/policies/{policyId}/status`). Full policy field editing is intentionally omitted rather than mocked.
4. **No `DELETE /api/admin/officers/{officerId}`**: Admin enables/disables officers via `PATCH /api/admin/officers/{officerId}/status`.
