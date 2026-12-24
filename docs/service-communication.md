# Service-to-Service Communication & Resilience

All inter-service communication is synchronous REST via **Spring Cloud OpenFeign**, resolved dynamically through **Netflix Eureka** and **Spring Cloud LoadBalancer** (`@FeignClient(name = "<SERVICE-NAME>")`). Zero hostnames or IP addresses are hardcoded in Java code.

## Inter-Service Call Graph

- `claim-service` -> `POLICY-SERVICE`: preliminary 7-step eligibility check (`GET /internal/policies/{policyId}/eligibility`).
- `document-service` -> `CLAIM-SERVICE`: claim ownership verification (`GET /internal/claims/{claimId}`) and re-review notification (`POST /internal/claims/{claimId}/documents-uploaded`).
- `review-service` -> `CLAIM-SERVICE`, `POLICY-SERVICE`, `DOCUMENT-SERVICE`, `PAYMENT-SERVICE`: aggregates claim/policy/document data, updates stages, records policy verification & coverage usage, and initiates payments.
- `payment-service` -> `CLAIM-SERVICE`: updates claim payment status to `COMPLETED` (`SETTLED`) or `FAILED` (`PUT /internal/claims/{claimId}/payment-status`).

## Internal Security Boundary

1. `api-gateway` runs `InternalRouteBlockFilter` (`WebFilter` with `HIGHEST_PRECEDENCE + 1`) to reject any external request containing `/internal/` with HTTP `403 FORBIDDEN_INTERNAL_ROUTE`.
2. Every downstream business service runs `InternalServiceTokenFilter` requiring `X-Internal-Service-Token` matching `${INTERNAL_SERVICE_TOKEN}` in an isolated stateless `SecurityContext`.
3. Every OpenFeign `RequestInterceptor` injects `X-Internal-Service-Token` and propagates `X-Correlation-Id` (alongside OpenTelemetry `traceparent` headers).

## Concurrency, Idempotency & Partial Failure Handling

- **Coverage Overspend Prevention**: `PolicyRepository.findByIdOrPolicyNumberForUpdate` uses `PESSIMISTIC_WRITE` row locking inside `@Transactional`, combined with `uk_policy_claim_usage (policy_id, claim_id)` so concurrent approvals cannot exceed coverage and retries do not double-deduct.
- **S3 + DB Partial Failure**: `DocumentServiceImpl` uploads to Amazon S3 first; if PostgreSQL metadata save fails, it deletes the uploaded S3 object cleanly. If S3 upload fails, no metadata row is saved.
- **Approval When Payment Service Is Down**: `ReviewServiceImpl` saves the officer's approval, deducts policy usage, updates Claim Service, and catches `FeignException` from `PaymentServiceClient`, setting `paymentInitiationPending = true` so officers can safely retry via `POST /api/reviews/{claimId}/retry-payment-initiation`.
- **Payment Creation & Settlement Safety**: `PaymentServiceImpl` enforces unique `claim_id` and `idempotency_key` constraints, records `PaymentAttempt` rows for every run, rejects duplicate processing on `COMPLETED` payments (`409 Conflict`), and sets `claimSyncPending = true` if Claim Service is unreachable after payment succeeds.
