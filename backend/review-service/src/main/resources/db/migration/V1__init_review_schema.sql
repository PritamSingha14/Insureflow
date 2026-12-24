-- Initial schema for Review Service (insureflow_review_db)
CREATE TABLE review_assignments (
    id VARCHAR(64) PRIMARY KEY,
    claim_id VARCHAR(64) NOT NULL UNIQUE,
    officer_id VARCHAR(64) NOT NULL,
    assignment_status VARCHAR(30) NOT NULL,
    assigned_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_review_assignments_officer_id ON review_assignments(officer_id);

CREATE TABLE review_decisions (
    id VARCHAR(64) PRIMARY KEY,
    claim_id VARCHAR(64) NOT NULL,
    officer_id VARCHAR(64) NOT NULL,
    stage VARCHAR(40) NOT NULL,
    decision VARCHAR(40) NOT NULL,
    remarks VARCHAR(500),
    approved_amount NUMERIC(15, 2),
    payment_initiation_pending BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_review_decisions_claim_id ON review_decisions(claim_id);
CREATE INDEX idx_review_decisions_officer_id ON review_decisions(officer_id);
