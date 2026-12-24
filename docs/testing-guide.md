# InsureFlow Backend Testing Guide

## Running Automated Unit & Integration Tests

Run the full Maven reactor test suite across all 9 services:
```powershell
cd backend
mvn test
```

Run tests for an individual microservice:
```powershell
cd backend
mvn test -pl claim-service
```

## Covered Test Scenarios (20-Point Verification Checklist)

1. **Customer Registration & Login**: `UserAuthIntegrationTest#customerRegistrationLoginProfileAndLogoutFlow` (BCrypt hashing, session issuance, `GET /api/users/me`, logout invalidation).
2. **Officer Login & Customer Access Denial**: `UserAuthIntegrationTest#adminCreatesOfficerAndOfficerLogsIn`, `ReviewIntegrationTest#customerIsDeniedAccessToOfficerReviewEndpoints`.
3. **Policy Validation (7 Rules)**: `PolicyServiceImplTest` + `PolicyIntegrationTest` (`POL1001` ₹4,00,000 available check, wrong owner, incident date outside validity, expired/restricted policy).
4. **Claim Creation**: `ClaimIntegrationTest#createClaimAndTrackStagesAndBlockOtherCustomers` (Feign call to Policy Service, `CLM-2026-000001` generation, 4-stage initialization).
5. **Document Upload & Metadata Persistence**: `DocumentIntegrationTest#uploadDocumentToS3AndGeneratePresignedDownloadUrl` + `DocumentFileValidatorTest` (magic bytes + S3 failure rollback).
6. **Officer Policy Verification**: `ReviewServiceImpl` + `ClaimIntegrationTest` (`POLICY` -> `VERIFIED`).
7. **Officer Requests Additional Documents**: `ClaimStateValidatorTest` & `ReviewServiceImpl#reviewDocuments` (`MORE_DOCUMENTS_REQUIRED` -> `MORE_INFO_REQUIRED`).
8. **Customer Uploads Additional Documents**: `DocumentServiceImpl` notifies `ClaimServiceClient#notifyDocumentsUploaded` moving `MORE_DOCUMENTS_REQUIRED` back to `PENDING`.
9. **Officer Verifies Documents**: `ClaimIntegrationTest` (`DOCUMENT` -> `VERIFIED`).
10. **Claim Approval**: `ReviewIntegrationTest#officerApprovalPreservesApprovalWhenPaymentServiceIsUnavailable`, `ClaimStateValidatorTest`.
11. **Payment Creation**: `PaymentIntegrationTest#idempotentCreationFailureRetryAndDuplicateProtection`.
12. **Successful Simulated Payment**: `PaymentIntegrationTest#preservesCompletedPaymentWhenClaimServiceUnavailable`.
13. **Failed Simulated Payment & Retry**: `PaymentIntegrationTest#idempotentCreationFailureRetryAndDuplicateProtection` (Attempt #1 `FAILED`, Attempt #2 `COMPLETED` on same `Payment` row).
14. **Customer Tracking After Settlement**: `ClaimIntegrationTest` (`overallStatus = SETTLED`, `paymentReference = PAY-2026-000001`).
15. **Redis-Backed Session Sharing**: Shared `INSUREFLOW_SESSION` cookie with `useBase64Encoding=false` across Gateway (`GatewaySessionConfig`) and all 6 services (`SecurityConfig`).
16. **Dashboard Cache Hit, Miss & Invalidation**: `DashboardCacheServiceTest` (`officer:dashboard:*` keys, 45s TTL, selective key deletion, `ReviewIntegrationTest` fallback when Redis is unavailable).
17. **Service Discovery & Load Balancing**: Eureka (`discovery-server`) + `lb://` Gateway routes + `@FeignClient(name = "...")` + second `claim-service` instance on port `8084`.
18. **Unauthorized Cross-Customer Access Blocked**: `PolicyIntegrationTest`, `ClaimIntegrationTest`, `PaymentIntegrationTest` (`403 ACCESS_DENIED`).
19. **Payment Duplicate Request Protection**: `PaymentIntegrationTest` (idempotent `POST /internal/payments` + `409 PAYMENT_ALREADY_PROCESSED` on duplicate `/process`).
20. **Failure Recovery When Inter-Service Call Unavailable**: `ClaimIntegrationTest` (`503 EXTERNAL_SERVICE_UNAVAILABLE`), `ReviewIntegrationTest` (`paymentInitiationPending=true`), `PaymentIntegrationTest` (`claimSyncPending=true`).
