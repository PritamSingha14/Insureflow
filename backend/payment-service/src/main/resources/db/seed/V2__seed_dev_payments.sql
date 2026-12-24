-- Idempotent development seed data for Payment Service (insureflow_payment_db)

INSERT INTO payments (
    id, claim_id, claim_number, customer_id, payment_reference, approved_amount, currency,
    payment_status, idempotency_key, claim_sync_pending, version, created_at, processed_at, updated_at
) VALUES
(
    'pay-seed-000001', 'clm-seed-000005', 'CLM-2026-000005', 'USR102', 'PAY-2026-000001',
    70000.00, 'INR', 'READY', 'PAY-INIT-clm-seed-000005', FALSE, 0, CURRENT_TIMESTAMP, NULL, CURRENT_TIMESTAMP
),
(
    'pay-seed-000002', 'clm-seed-000007', 'CLM-2026-000007', 'USR102', 'PAY-2026-000002',
    60000.00, 'INR', 'FAILED', 'PAY-INIT-clm-seed-000007', FALSE, 0, CURRENT_TIMESTAMP, NULL, CURRENT_TIMESTAMP
),
(
    'pay-seed-000003', 'clm-seed-000008', 'CLM-2026-000008', 'USR102', 'PAY-2026-000003',
    100000.00, 'INR', 'COMPLETED', 'PAY-INIT-clm-seed-000008', FALSE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO payment_attempts (
    id, payment_id, attempt_number, status, failure_reason, attempted_at
) VALUES
('ATT-SEED-002A', 'pay-seed-000002', 1, 'FAILED', 'Simulated bank gateway timeout.', CURRENT_TIMESTAMP),
('ATT-SEED-003A', 'pay-seed-000003', 1, 'COMPLETED', NULL, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

-- Advance sequence past seeded payment references safely
SELECT setval('payment_ref_seq', GREATEST((SELECT last_value FROM payment_ref_seq), 100), true);
