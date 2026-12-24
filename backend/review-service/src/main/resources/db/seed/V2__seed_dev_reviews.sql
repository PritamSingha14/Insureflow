-- Idempotent development seed data for Review Service (insureflow_review_db)

INSERT INTO review_assignments (
    id, claim_id, officer_id, assignment_status, assigned_at, updated_at
) VALUES
('ASN-SEED-003', 'clm-seed-000003', 'USR-OFF-101', 'IN_PROGRESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('ASN-SEED-004', 'clm-seed-000004', 'USR-OFF-101', 'IN_PROGRESS', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('ASN-SEED-005', 'clm-seed-000005', 'USR-OFF-101', 'COMPLETED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('ASN-SEED-006', 'clm-seed-000006', 'USR-OFF-102', 'COMPLETED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('ASN-SEED-007', 'clm-seed-000007', 'USR-OFF-101', 'COMPLETED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('ASN-SEED-008', 'clm-seed-000008', 'USR-OFF-102', 'COMPLETED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

INSERT INTO review_decisions (
    id, claim_id, officer_id, stage, decision, remarks, approved_amount, payment_initiation_pending, created_at
) VALUES
('DEC-SEED-003A', 'clm-seed-000003', 'USR-OFF-101', 'POLICY_VERIFICATION', 'VERIFIED', 'Policy active and vehicle matches.', NULL, FALSE, CURRENT_TIMESTAMP),
('DEC-SEED-004A', 'clm-seed-000004', 'USR-OFF-101', 'POLICY_VERIFICATION', 'VERIFIED', 'Policy ownership and date verified.', NULL, FALSE, CURRENT_TIMESTAMP),
('DEC-SEED-004B', 'clm-seed-000004', 'USR-OFF-101', 'DOCUMENT_VERIFICATION', 'MORE_DOCUMENTS_REQUIRED', 'Please upload garage repair estimate.', NULL, FALSE, CURRENT_TIMESTAMP),
('DEC-SEED-005A', 'clm-seed-000005', 'USR-OFF-101', 'FINAL_APPROVAL', 'APPROVED', 'Approved after assessment.', 70000.00, FALSE, CURRENT_TIMESTAMP),
('DEC-SEED-006A', 'clm-seed-000006', 'USR-OFF-102', 'POLICY_VERIFICATION', 'REJECTED', 'Own vehicle damage not covered under THIRD_PARTY_ONLY policy.', NULL, FALSE, CURRENT_TIMESTAMP),
('DEC-SEED-007A', 'clm-seed-000007', 'USR-OFF-101', 'FINAL_APPROVAL', 'APPROVED', 'Approved for payout.', 60000.00, FALSE, CURRENT_TIMESTAMP),
('DEC-SEED-008A', 'clm-seed-000008', 'USR-OFF-102', 'FINAL_APPROVAL', 'APPROVED', 'Approved and settled.', 100000.00, FALSE, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;
