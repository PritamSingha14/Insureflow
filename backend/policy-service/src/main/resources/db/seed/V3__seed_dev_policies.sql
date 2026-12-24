-- Idempotent development seed data for Policy Service (insureflow_policy_db)
-- Complements POL1001 & POL1002 from V2__seed_sample_policies.sql with 4 more policies.

INSERT INTO policies (
    id, policy_number, customer_id, policy_type, vehicle_registration_number,
    vehicle_model, start_date, expiry_date, coverage_amount, status, restrictions,
    version, created_at, updated_at
) VALUES
(
    'POL1003', 'POL1003', 'USR102', 'ZERO_DEPRECIATION_VEHICLE', 'KA01MN9012',
    'Tata Nexon EV', '2026-03-01', '2027-02-28', 800000.00, 'ACTIVE', NULL,
    0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'POL1004', 'POL1004', 'USR102', 'COMPREHENSIVE_VEHICLE', 'KA01PQ3456',
    'Maruti Swift ZXi', '2026-02-01', '2027-01-31', 450000.00, 'ACTIVE', NULL,
    0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'POL1005', 'POL1005', 'USR103', 'COMPREHENSIVE_VEHICLE', 'GJ01XY7890',
    'Mahindra XUV700', '2026-04-01', '2027-03-31', 1000000.00, 'SUSPENDED', 'NO_CLAIMS_ALLOWED',
    0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'POL1006', 'POL1006', 'USR103', 'THIRD_PARTY_VEHICLE', 'GJ01ZZ1122',
    'Toyota Innova Crysta', '2026-01-15', '2027-01-14', 300000.00, 'ACTIVE', 'THIRD_PARTY_ONLY',
    0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO NOTHING;

-- Policy verifications matching seeded claims in claim_db
INSERT INTO policy_verifications (
    id, policy_id, claim_id, officer_id, verified, remarks, verified_at
) VALUES
('PVER-SEED-003', 'POL1004', 'clm-seed-000003', 'USR-OFF-101', TRUE, 'Policy active and vehicle matches.', CURRENT_TIMESTAMP),
('PVER-SEED-004', 'POL1001', 'clm-seed-000004', 'USR-OFF-101', TRUE, 'Policy ownership and date verified.', CURRENT_TIMESTAMP),
('PVER-SEED-005', 'POL1003', 'clm-seed-000005', 'USR-OFF-101', TRUE, 'Zero depreciation policy verified.', CURRENT_TIMESTAMP),
('PVER-SEED-006', 'POL1006', 'clm-seed-000006', 'USR-OFF-102', FALSE, 'Own vehicle damage not covered under THIRD_PARTY_ONLY policy.', CURRENT_TIMESTAMP),
('PVER-SEED-007', 'POL1004', 'clm-seed-000007', 'USR-OFF-101', TRUE, 'Policy verified for accident claim.', CURRENT_TIMESTAMP),
('PVER-SEED-008', 'POL1003', 'clm-seed-000008', 'USR-OFF-102', TRUE, 'Policy verified for collision claim.', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

-- Approved claim coverage usage matching approved/payment_pending/settled seeded claims
INSERT INTO policy_claim_usage (
    id, policy_id, claim_id, approved_amount, created_at
) VALUES
('USG-SEED-005', 'POL1003', 'clm-seed-000005', 70000.00, CURRENT_TIMESTAMP),
('USG-SEED-007', 'POL1004', 'clm-seed-000007', 60000.00, CURRENT_TIMESTAMP),
('USG-SEED-008', 'POL1003', 'clm-seed-000008', 100000.00, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;
