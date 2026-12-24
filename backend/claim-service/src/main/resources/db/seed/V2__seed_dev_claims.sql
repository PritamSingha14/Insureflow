-- Idempotent development seed data for Claim Service (insureflow_claim_db)
-- Covers all 8 lifecycle states consistently with ClaimStateValidator.

INSERT INTO claims (
    id, claim_number, customer_id, policy_id, incident_date, incident_type,
    incident_description, requested_amount, approved_amount, overall_status,
    policy_status, document_status, approval_status, payment_status,
    policy_remarks, document_remarks, approval_remarks, payment_reference,
    version, created_at, updated_at
) VALUES
(
    'clm-seed-000001', 'CLM-2026-000001', 'USR101', 'POL1001', '2026-11-20', 'ACCIDENT',
    'Front bumper and headlight damage at intersection.', 45000.00, NULL,
    'SUBMITTED', 'PENDING', 'PENDING', 'PENDING', 'LOCKED',
    NULL, NULL, NULL, NULL, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'clm-seed-000002', 'CLM-2026-000002', 'USR102', 'POL1003', '2026-11-22', 'ACCIDENT',
    'Side mirror and door dent in parking area.', 30000.00, NULL,
    'SUBMITTED', 'PENDING', 'PENDING', 'PENDING', 'LOCKED',
    NULL, NULL, NULL, NULL, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'clm-seed-000003', 'CLM-2026-000003', 'USR102', 'POL1004', '2026-11-24', 'ACCIDENT',
    'Rear fender damage from traffic collision.', 55000.00, NULL,
    'IN_REVIEW', 'VERIFIED', 'PENDING', 'PENDING', 'LOCKED',
    'Policy active and vehicle matches.', NULL, NULL, NULL, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'clm-seed-000004', 'CLM-2026-000004', 'USR101', 'POL1001', '2026-11-25', 'ACCIDENT',
    'Windshield crack and hood dent.', 35000.00, NULL,
    'MORE_INFO_REQUIRED', 'VERIFIED', 'MORE_DOCUMENTS_REQUIRED', 'PENDING', 'LOCKED',
    'Policy ownership and date verified.', 'Please upload garage repair estimate.', NULL, NULL, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'clm-seed-000005', 'CLM-2026-000005', 'USR102', 'POL1003', '2026-11-18', 'ACCIDENT',
    'Suspension and wheel arch damage.', 80000.00, 70000.00,
    'APPROVED', 'VERIFIED', 'VERIFIED', 'APPROVED', 'READY',
    'Zero depreciation policy verified.', 'All required documents verified.', 'Approved after assessment.', 'PAY-2026-000001', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'clm-seed-000006', 'CLM-2026-000006', 'USR103', 'POL1006', '2026-11-19', 'THIRD_PARTY_DAMAGE',
    'Own bumper repair requested under third-party policy.', 25000.00, NULL,
    'REJECTED', 'REJECTED', 'PENDING', 'REJECTED', 'LOCKED',
    'Own vehicle damage not covered under THIRD_PARTY_ONLY policy.', NULL, NULL, NULL, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'clm-seed-000007', 'CLM-2026-000007', 'USR102', 'POL1004', '2026-11-15', 'ACCIDENT',
    'Rear axle and tail lamp replacement.', 65000.00, 60000.00,
    'PAYMENT_PENDING', 'VERIFIED', 'VERIFIED', 'APPROVED', 'FAILED',
    'Policy verified for accident claim.', 'Documents accepted.', 'Approved for payout.', 'PAY-2026-000002', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'clm-seed-000008', 'CLM-2026-000008', 'USR102', 'POL1003', '2026-11-10', 'ACCIDENT',
    'Battery tray and front chassis repair.', 120000.00, 100000.00,
    'SETTLED', 'VERIFIED', 'VERIFIED', 'APPROVED', 'COMPLETED',
    'Policy verified for collision claim.', 'All documents accepted.', 'Approved and settled.', 'PAY-2026-000003', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO claim_status_history (
    id, claim_id, stage, old_status, new_status, changed_by, remarks, created_at
) VALUES
('hist-seed-1', 'clm-seed-000001', 'POLICY', 'NONE', 'SUBMITTED', 'USR101', 'Claim submitted for review.', CURRENT_TIMESTAMP),
('hist-seed-2', 'clm-seed-000002', 'POLICY', 'NONE', 'SUBMITTED', 'USR102', 'Claim submitted for review.', CURRENT_TIMESTAMP),
('hist-seed-3', 'clm-seed-000003', 'POLICY', 'PENDING', 'VERIFIED', 'USR-OFF-101', 'Policy active and vehicle matches.', CURRENT_TIMESTAMP),
('hist-seed-4', 'clm-seed-000004', 'DOCUMENT', 'PENDING', 'MORE_DOCUMENTS_REQUIRED', 'USR-OFF-101', 'Please upload garage repair estimate.', CURRENT_TIMESTAMP),
('hist-seed-5', 'clm-seed-000005', 'APPROVAL', 'UNDER_REVIEW', 'APPROVED', 'USR-OFF-101', 'Approved after assessment.', CURRENT_TIMESTAMP),
('hist-seed-6', 'clm-seed-000006', 'POLICY', 'PENDING', 'REJECTED', 'USR-OFF-102', 'Own vehicle damage not covered under THIRD_PARTY_ONLY policy.', CURRENT_TIMESTAMP),
('hist-seed-7', 'clm-seed-000007', 'PAYMENT', 'PROCESSING', 'FAILED', 'PAYMENT-SERVICE', 'Simulated bank gateway timeout.', CURRENT_TIMESTAMP),
('hist-seed-8', 'clm-seed-000008', 'PAYMENT', 'PROCESSING', 'COMPLETED', 'PAYMENT-SERVICE', 'Simulated payment settled successfully.', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

-- Advance sequence past seeded claim numbers safely
SELECT setval('claim_number_seq', GREATEST((SELECT last_value FROM claim_number_seq), 100), true);
