-- Idempotent development seed data for Document Service (insureflow_document_db)

INSERT INTO documents (
    id, claim_id, customer_id, document_type, original_file_name, content_type,
    s3_bucket, s3_object_key, file_size, checksum, verification_status, uploaded_at, updated_at
) VALUES
(
    'DOC-SEED-003', 'clm-seed-000003', 'USR102', 'ACCIDENT_PHOTO', 'rear-fender.jpg', 'image/jpeg',
    'insureflow-claim-documents', 'claims/CLM-2026-000003/DOC-SEED-003/rear-fender.jpg',
    245760, 'seed-checksum-003', 'PENDING', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'DOC-SEED-004', 'clm-seed-000004', 'USR101', 'ACCIDENT_PHOTO', 'windshield-crack.jpg', 'image/jpeg',
    'insureflow-claim-documents', 'claims/CLM-2026-000004/DOC-SEED-004/windshield-crack.jpg',
    198400, 'seed-checksum-004', 'MORE_DOCUMENTS_REQUIRED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'DOC-SEED-005', 'clm-seed-000005', 'USR102', 'REPAIR_ESTIMATE', 'suspension-estimate.pdf', 'application/pdf',
    'insureflow-claim-documents', 'claims/CLM-2026-000005/DOC-SEED-005/suspension-estimate.pdf',
    312000, 'seed-checksum-005', 'VERIFIED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'DOC-SEED-007', 'clm-seed-000007', 'USR102', 'REPAIR_ESTIMATE', 'axle-estimate.pdf', 'application/pdf',
    'insureflow-claim-documents', 'claims/CLM-2026-000007/DOC-SEED-007/axle-estimate.pdf',
    275000, 'seed-checksum-007', 'VERIFIED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'DOC-SEED-008', 'clm-seed-000008', 'USR102', 'REPAIR_ESTIMATE', 'battery-chassis-estimate.pdf', 'application/pdf',
    'insureflow-claim-documents', 'claims/CLM-2026-000008/DOC-SEED-008/battery-chassis-estimate.pdf',
    410000, 'seed-checksum-008', 'VERIFIED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO document_verifications (
    id, document_id, claim_id, officer_id, status, remarks, verified_at
) VALUES
('DVER-SEED-004', 'DOC-SEED-004', 'clm-seed-000004', 'USR-OFF-101', 'MORE_DOCUMENTS_REQUIRED', 'Please upload garage repair estimate.', CURRENT_TIMESTAMP),
('DVER-SEED-005', 'DOC-SEED-005', 'clm-seed-000005', 'USR-OFF-101', 'VERIFIED', 'All required documents verified.', CURRENT_TIMESTAMP),
('DVER-SEED-007', 'DOC-SEED-007', 'clm-seed-000007', 'USR-OFF-101', 'VERIFIED', 'Documents accepted.', CURRENT_TIMESTAMP),
('DVER-SEED-008', 'DOC-SEED-008', 'clm-seed-000008', 'USR-OFF-102', 'VERIFIED', 'All documents accepted.', CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;
