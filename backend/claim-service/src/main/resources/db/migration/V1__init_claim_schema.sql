-- Initial schema for Claim Service (insureflow_claim_db)
CREATE SEQUENCE claim_number_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE claims (
    id VARCHAR(64) PRIMARY KEY,
    claim_number VARCHAR(40) NOT NULL UNIQUE,
    customer_id VARCHAR(64) NOT NULL,
    policy_id VARCHAR(64) NOT NULL,
    incident_date DATE NOT NULL,
    incident_type VARCHAR(40) NOT NULL,
    incident_description VARCHAR(1000) NOT NULL,
    requested_amount NUMERIC(15, 2) NOT NULL,
    approved_amount NUMERIC(15, 2),
    overall_status VARCHAR(30) NOT NULL,
    policy_status VARCHAR(30) NOT NULL,
    document_status VARCHAR(40) NOT NULL,
    approval_status VARCHAR(30) NOT NULL,
    payment_status VARCHAR(30) NOT NULL,
    policy_remarks VARCHAR(500),
    document_remarks VARCHAR(500),
    approval_remarks VARCHAR(500),
    payment_reference VARCHAR(64),
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_claims_customer_id ON claims(customer_id);
CREATE INDEX idx_claims_overall_status ON claims(overall_status);
CREATE INDEX idx_claims_policy_status ON claims(policy_status);
CREATE INDEX idx_claims_document_status ON claims(document_status);
CREATE INDEX idx_claims_approval_status ON claims(approval_status);

CREATE TABLE claim_status_history (
    id VARCHAR(64) PRIMARY KEY,
    claim_id VARCHAR(64) NOT NULL,
    stage VARCHAR(30) NOT NULL,
    old_status VARCHAR(40) NOT NULL,
    new_status VARCHAR(40) NOT NULL,
    changed_by VARCHAR(64) NOT NULL,
    remarks VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_history_claim FOREIGN KEY (claim_id) REFERENCES claims(id) ON DELETE CASCADE
);

CREATE INDEX idx_claim_history_claim_id ON claim_status_history(claim_id);
