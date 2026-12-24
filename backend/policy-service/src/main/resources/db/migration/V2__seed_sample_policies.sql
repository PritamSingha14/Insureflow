-- Preloaded sample vehicle insurance policies matching the InsureFlow running example.
-- Policy POL1001 belongs to Rahul Sharma (USR101) with 5,00,000 coverage and 1,00,000 prior usage -> 4,00,000 available.

INSERT INTO policies (
    id, policy_number, customer_id, policy_type, vehicle_registration_number,
    vehicle_model, start_date, expiry_date, coverage_amount, status, restrictions,
    version, created_at, updated_at
) VALUES
(
    'POL1001', 'POL1001', 'USR101', 'COMPREHENSIVE_VEHICLE', 'MH12AB1234',
    'Hyundai Creta SX', '2026-01-01', '2027-01-01', 500000.00, 'ACTIVE', NULL,
    0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'POL1002', 'POL1002', 'USR101', 'THIRD_PARTY_VEHICLE', 'MH12CD5678',
    'Honda Activa 6G', '2024-01-01', '2025-01-01', 200000.00, 'EXPIRED', 'THIRD_PARTY_ONLY',
    0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
);

INSERT INTO policy_claim_usage (
    id, policy_id, claim_id, approved_amount, created_at
) VALUES
(
    'USG-SEED-001', 'POL1001', 'CLM-2025-000999', 100000.00, CURRENT_TIMESTAMP
);
