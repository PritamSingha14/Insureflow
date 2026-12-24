-- Initial schema for Policy Service (insureflow_policy_db)
CREATE TABLE policies (
    id VARCHAR(64) PRIMARY KEY,
    policy_number VARCHAR(50) NOT NULL UNIQUE,
    customer_id VARCHAR(64) NOT NULL,
    policy_type VARCHAR(40) NOT NULL,
    vehicle_registration_number VARCHAR(30) NOT NULL,
    vehicle_model VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    coverage_amount NUMERIC(15, 2) NOT NULL,
    status VARCHAR(30) NOT NULL,
    restrictions VARCHAR(255),
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_policies_customer_id ON policies(customer_id);
CREATE INDEX idx_policies_status ON policies(status);

CREATE TABLE policy_claim_usage (
    id VARCHAR(64) PRIMARY KEY,
    policy_id VARCHAR(64) NOT NULL,
    claim_id VARCHAR(64) NOT NULL,
    approved_amount NUMERIC(15, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_policy_claim_usage UNIQUE (policy_id, claim_id),
    CONSTRAINT fk_usage_policy FOREIGN KEY (policy_id) REFERENCES policies(id) ON DELETE CASCADE
);

CREATE INDEX idx_policy_usage_policy_id ON policy_claim_usage(policy_id);

CREATE TABLE policy_verifications (
    id VARCHAR(64) PRIMARY KEY,
    policy_id VARCHAR(64) NOT NULL,
    claim_id VARCHAR(64) NOT NULL,
    officer_id VARCHAR(64) NOT NULL,
    verified BOOLEAN NOT NULL,
    remarks VARCHAR(500),
    verified_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_policy_claim_verification UNIQUE (policy_id, claim_id),
    CONSTRAINT fk_verification_policy FOREIGN KEY (policy_id) REFERENCES policies(id) ON DELETE CASCADE
);
