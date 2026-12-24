# Database Design (Database-per-Service)

InsureFlow uses a single PostgreSQL 18 server hosting **six isolated databases**, managed strictly via **Flyway migrations** (`spring.jpa.hibernate.ddl-auto=validate`). There are **zero cross-service foreign keys**.

## 1. `insureflow_user_db` (`user-service`)
- **`users`**: `id`, `full_name`, `email` (unique), `password_hash`, `phone_number`, `role`, `enabled`, `must_change_password`, `version`, `created_at`, `updated_at`
- **`officer_profiles`**: `id`, `user_id` (unique FK -> `users.id`), `employee_code` (unique), `department`, `designation`, `created_at`

## 2. `insureflow_policy_db` (`policy-service`)
- **`policies`**: `id`, `policy_number` (unique), `customer_id`, `policy_type`, `vehicle_registration_number`, `vehicle_model`, `start_date`, `expiry_date`, `coverage_amount`, `status`, `restrictions`, `version`, `created_at`, `updated_at`
- **`policy_claim_usage`**: `id`, `policy_id` (FK -> `policies.id`), `claim_id`, `approved_amount`, `created_at` — unique constraint `(policy_id, claim_id)` guarantees idempotent deductions.
- **`policy_verifications`**: `id`, `policy_id` (FK -> `policies.id`), `claim_id`, `officer_id`, `verified`, `remarks`, `verified_at` — unique constraint `(policy_id, claim_id)`.
- **Seed Data (`V2__seed_sample_policies.sql`)**: Preloads `POL1001` for `USR101` (`₹5,00,000` coverage, `₹1,00,000` prior usage -> `₹4,00,000` available) and `POL1002` (`EXPIRED`).

## 3. `insureflow_claim_db` (`claim-service`)
- **`claim_number_seq`**: PostgreSQL sequence generating `CLM-YYYY-000001`.
- **`claims`**: `id`, `claim_number` (unique), `customer_id`, `policy_id`, `incident_date`, `incident_type`, `incident_description`, `requested_amount`, `approved_amount`, `overall_status`, `policy_status`, `document_status`, `approval_status`, `payment_status`, `policy_remarks`, `document_remarks`, `approval_remarks`, `payment_reference`, `version`, `created_at`, `updated_at`
- **`claim_status_history`**: `id`, `claim_id` (FK -> `claims.id`), `stage`, `old_status`, `new_status`, `changed_by`, `remarks`, `created_at`

## 4. `insureflow_document_db` (`document-service`)
- **`documents`**: `id`, `claim_id`, `customer_id`, `document_type`, `original_file_name`, `content_type`, `s3_bucket`, `s3_object_key` (unique), `file_size`, `checksum` (SHA-256), `verification_status`, `uploaded_at`, `updated_at`
- **`document_verifications`**: `id`, `document_id` (FK -> `documents.id`), `claim_id`, `officer_id`, `status`, `remarks`, `verified_at`

## 5. `insureflow_review_db` (`review-service`)
- **`review_assignments`**: `id`, `claim_id` (unique), `officer_id`, `assignment_status`, `assigned_at`, `updated_at`
- **`review_decisions`**: `id`, `claim_id`, `officer_id`, `stage`, `decision`, `remarks`, `approved_amount`, `payment_initiation_pending`, `created_at`

## 6. `insureflow_payment_db` (`payment-service`)
- **`payment_ref_seq`**: PostgreSQL sequence generating `PAY-YYYY-000001`.
- **`payments`**: `id`, `claim_id` (unique), `claim_number`, `customer_id`, `payment_reference` (unique), `approved_amount`, `currency`, `payment_status`, `idempotency_key` (unique), `claim_sync_pending`, `version`, `created_at`, `processed_at`, `updated_at`
- **`payment_attempts`**: `id`, `payment_id` (FK -> `payments.id`), `attempt_number`, `status`, `failure_reason`, `attempted_at`
