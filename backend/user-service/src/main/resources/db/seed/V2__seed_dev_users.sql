-- Idempotent development seed data for User Service (insureflow_user_db)
-- Development-only passwords:
--   Customers: Customer@123
--   Officers : Officer@123

INSERT INTO users (
    id, full_name, email, password_hash, phone_number, role, enabled, must_change_password, version, created_at, updated_at
) VALUES
(
    'USR101', 'Rahul Sharma', 'rahul.sharma@insureflow.test',
    '$2a$10$x8sxY5zsxxsNONf.Hy./heGtC3utCErv3FhgK2/7FgyZJs7jXIKOm',
    '+919876543210', 'CUSTOMER', TRUE, FALSE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'USR102', 'Priya Nair', 'priya.nair@insureflow.test',
    '$2a$10$x8sxY5zsxxsNONf.Hy./heGtC3utCErv3FhgK2/7FgyZJs7jXIKOm',
    '+919876543211', 'CUSTOMER', TRUE, FALSE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'USR103', 'Vikram Patel', 'vikram.patel@insureflow.test',
    '$2a$10$x8sxY5zsxxsNONf.Hy./heGtC3utCErv3FhgK2/7FgyZJs7jXIKOm',
    '+919876543212', 'CUSTOMER', TRUE, FALSE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'USR-OFF-101', 'Amit Roy', 'amit.roy@insureflow.local',
    '$2a$10$Y0R.zd/aeQmN5BHoqCWU4el77xT94Rs/w8430SScIswYuGtrpBgOW',
    '+919811112221', 'REVIEW_OFFICER', TRUE, FALSE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'USR-OFF-102', 'Neha Kapoor', 'neha.kapoor@insureflow.local',
    '$2a$10$Y0R.zd/aeQmN5BHoqCWU4el77xT94Rs/w8430SScIswYuGtrpBgOW',
    '+919811112222', 'REVIEW_OFFICER', TRUE, FALSE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'USR-OFF-103', 'Suresh Menon', 'suresh.menon@insureflow.local',
    '$2a$10$Y0R.zd/aeQmN5BHoqCWU4el77xT94Rs/w8430SScIswYuGtrpBgOW',
    '+919811112223', 'REVIEW_OFFICER', TRUE, TRUE, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO officer_profiles (
    id, user_id, employee_code, department, designation, created_at
) VALUES
(
    'OFF101', 'USR-OFF-101', 'EMP-101', 'Motor Claims', 'Senior Review Officer', CURRENT_TIMESTAMP
),
(
    'OFF102', 'USR-OFF-102', 'EMP-102', 'Total Loss & Theft', 'Claims Specialist', CURRENT_TIMESTAMP
),
(
    'OFF103', 'USR-OFF-103', 'EMP-103', 'Third Party Claims', 'Review Officer', CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO NOTHING;
