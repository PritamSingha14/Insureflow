# InsureFlow API Documentation

All public requests go through **API Gateway (`http://localhost:8080`)**.
Internal service-to-service endpoints (`/internal/**`) are **blocked externally** (`403 FORBIDDEN_INTERNAL_ROUTE`) and require `X-Internal-Service-Token` between microservices.

Swagger UI is enabled per service at `/swagger-ui/index.html` and OpenAPI JSON at `/v3/api-docs`.

---

## 1. User Service (`8081` -> `/api/auth/**`, `/api/users/**`, `/api/admin/officers/**`, `/api/admin/system/**`)

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a `CUSTOMER` account (BCrypt password) |
| `POST` | `/api/auth/login` | Public | Authenticate and issue Redis-backed `INSUREFLOW_SESSION` cookie |
| `POST` | `/api/auth/logout` | Authenticated | Invalidate Redis session & clear cookie |
| `POST` | `/api/auth/change-password` | Authenticated | Update password & clear `mustChangePassword` |
| `GET` | `/api/users/me` | Authenticated | Fetch authenticated user's profile |
| `PUT` | `/api/users/me` | Authenticated | Update `fullName` and `phoneNumber` |
| `POST` | `/api/admin/officers` | `ADMIN` | Create a `REVIEW_OFFICER` (`mustChangePassword=true`) |
| `GET` | `/api/admin/officers` | `ADMIN` | Paginated officer list |
| `GET` | `/api/admin/officers/{officerId}` | `ADMIN` | Get officer details |
| `PATCH` | `/api/admin/officers/{officerId}/status` | `ADMIN` | Enable/disable officer |
| `GET` | `/api/admin/system/summary` | `ADMIN` | Basic user & officer counts |
| `GET` | `/internal/users/{userId}` | Internal | Service-to-service user lookup |

### Example: Register & Login
```json
// POST /api/auth/register
{
  "fullName": "Rahul Sharma",
  "email": "rahul.sharma@example.com",
  "phoneNumber": "+919876543210",
  "password": "RahulPassword123!"
}
```

---

## 2. Policy Service (`8082` -> `/api/policies/**`, `/api/admin/policies/**`)

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/policies` | `ADMIN` | Create vehicle insurance policy |
| `GET` | `/api/policies/{policyId}` | Owner / `REVIEW_OFFICER` / `ADMIN` | Get policy details & remaining coverage |
| `GET` | `/api/policies/customer/{customerId}` | Owner / `REVIEW_OFFICER` / `ADMIN` | Paginated customer policies |
| `GET` | `/api/policies/{policyId}/eligibility` | Authenticated | 7-step eligibility check (`incidentDate`, `incidentType`, `requestedAmount`) |
| `GET` | `/api/admin/policies` | `ADMIN` | Paginated list of all policies |
| `PATCH` | `/api/admin/policies/{policyId}/status` | `ADMIN` | Update policy status (`ACTIVE`, `SUSPENDED`, `EXPIRED`, `CANCELLED`) |
| `GET` | `/internal/policies/{policyId}` | Internal | Internal policy lookup |
| `GET` | `/internal/policies/{policyId}/eligibility` | Internal | Eligibility check called by Claim Service |
| `POST` | `/internal/policies/{policyId}/verification` | Internal | Formal officer policy verification record |
| `POST` | `/internal/policies/{policyId}/usage` | Internal | Concurrency-safe, idempotent coverage deduction |

---

## 3. Claim Service (`8083` -> `/api/claims/**`)

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/claims` | `CUSTOMER` | Submit claim (or `draft: true`) |
| `POST` | `/api/claims/{claimId}/submit` | `CUSTOMER` | Submit a `DRAFT` claim |
| `GET` | `/api/claims/{claimId}` | Owner / `REVIEW_OFFICER` / `ADMIN` | Claim details |
| `GET` | `/api/claims/customer/{customerId}` | Owner / `REVIEW_OFFICER` / `ADMIN` | Paginated customer claims |
| `GET` | `/api/claims/{claimId}/tracking` | Owner / `REVIEW_OFFICER` / `ADMIN` | Consolidated 4-stage tracking response |
| `GET` | `/api/claims/{claimId}/history` | Owner / `REVIEW_OFFICER` / `ADMIN` | Stage transition audit history |
| `GET` | `/api/claims/officer/pending` | `REVIEW_OFFICER` / `ADMIN` | Paginated officer pending queue |
| `GET` | `/api/claims/officer/dashboard` | `REVIEW_OFFICER` / `ADMIN` | Live dashboard counts from PostgreSQL |
| `GET` | `/internal/claims/{claimId}` | Internal | Internal claim details |
| `PATCH` | `/internal/claims/{claimId}/status` | Internal | Update validated stage status |
| `PUT` | `/internal/claims/{claimId}/approval` | Internal | Record approval & unlock payment stage |
| `PUT` | `/internal/claims/{claimId}/payment-status` | Internal | Update payment result & settle claim |

### Example: Create Claim & Consolidated Tracking
```json
// POST /api/claims
{
  "policyId": "POL1001",
  "incidentDate": "2026-12-01",
  "incidentType": "ACCIDENT",
  "incidentDescription": "Vehicle damaged in an accident.",
  "requestedAmount": 60000
}
```
```json
// GET /api/claims/CLM-2026-000001/tracking
{
  "claimNumber": "CLM-2026-000001",
  "overallStatus": "SETTLED",
  "requestedAmount": 60000.00,
  "approvedAmount": 50000.00,
  "stages": {
    "policyVerification": { "status": "VERIFIED", "remarks": "Policy verified" },
    "documentVerification": { "status": "VERIFIED", "remarks": "All required documents accepted" },
    "approval": { "status": "APPROVED", "remarks": "Claim approved" },
    "payment": { "status": "COMPLETED", "paymentReference": "PAY-2026-000001" }
  }
}
```

---

## 4. Document Service (`8085` -> `/api/documents/**`)

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/documents/claim/{claimId}` | `CUSTOMER` | Multipart upload (`files`, `documentType`) to private Amazon S3 |
| `GET` | `/api/documents/claim/{claimId}` | Owner / `REVIEW_OFFICER` / `ADMIN` | List claim documents metadata |
| `GET` | `/api/documents/{documentId}` | Owner / `REVIEW_OFFICER` / `ADMIN` | Get single document metadata |
| `GET` | `/api/documents/{documentId}/download` | Owner / `REVIEW_OFFICER` / `ADMIN` | Short-lived (5 min) pre-signed S3 download URL |
| `DELETE` | `/api/documents/{documentId}` | Owner `CUSTOMER` | Delete unverified document in allowed claim state |
| `GET` | `/internal/documents/claim/{claimId}` | Internal | List documents for Review Service |
| `POST` | `/internal/documents/{documentId}/verification` | Internal | Record officer verification status |

---

## 5. Review Service (`8086` -> `/api/reviews/**`)

| Method | Path | Access | Description |
|---|---|---|---|
| `GET` | `/api/reviews/dashboard` | `REVIEW_OFFICER` / `ADMIN` | Officer dashboard summary (Redis cache-aside 45s TTL) |
| `GET` | `/api/reviews/pending` | `REVIEW_OFFICER` / `ADMIN` | Pending claims list |
| `GET` | `/api/reviews/{claimId}` | `REVIEW_OFFICER` / `ADMIN` | Aggregated Claim + Policy + Documents + Review History |
| `POST` | `/api/reviews/{claimId}/policy` | `REVIEW_OFFICER` / `ADMIN` | Verify or reject policy (`VERIFIED` / `REJECTED`) |
| `POST` | `/api/reviews/{claimId}/documents` | `REVIEW_OFFICER` / `ADMIN` | Verify, reject, or request `MORE_DOCUMENTS_REQUIRED` |
| `POST` | `/api/reviews/{claimId}/approval` | `REVIEW_OFFICER` / `ADMIN` | Approve (`approvedAmount`) or reject claim |
| `POST` | `/api/reviews/{claimId}/retry-payment-initiation` | `REVIEW_OFFICER` / `ADMIN` | Retry payment creation if Payment Service was unavailable |
| `GET` | `/api/reviews/{claimId}/history` | `REVIEW_OFFICER` / `ADMIN` | Review decision history |
| `GET` | `/api/reviews/assignments` | `REVIEW_OFFICER` / `ADMIN` | Logged-in officer's assigned claims |
| `POST` | `/api/reviews/{claimId}/assign` | `REVIEW_OFFICER` / `ADMIN` | Assign claim to officer |

---

## 6. Payment Service (`8087` -> `/api/payments/**`)

| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/internal/payments` | Internal | Idempotent payment creation (`READY`) |
| `GET` | `/api/payments/claim/{claimId}` | Owner / `REVIEW_OFFICER` / `ADMIN` | View payment by claim ID/number |
| `GET` | `/api/payments/{paymentId}` | Owner / `REVIEW_OFFICER` / `ADMIN` | View payment & attempt history |
| `POST` | `/api/payments/{paymentId}/process` | `REVIEW_OFFICER` / `ADMIN` | Trigger simulated payout (`simulateFailure` optional) |
| `POST` | `/api/payments/{paymentId}/retry` | `REVIEW_OFFICER` / `ADMIN` | Retry failed payout or pending claim sync |
