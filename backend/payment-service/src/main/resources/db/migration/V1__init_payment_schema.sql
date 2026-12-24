-- Initial schema for Payment Service (insureflow_payment_db)
CREATE SEQUENCE payment_ref_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE payments (
    id VARCHAR(64) PRIMARY KEY,
    claim_id VARCHAR(64) NOT NULL UNIQUE,
    claim_number VARCHAR(40),
    customer_id VARCHAR(64) NOT NULL,
    payment_reference VARCHAR(40) NOT NULL UNIQUE,
    approved_amount NUMERIC(15, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    payment_status VARCHAR(30) NOT NULL,
    idempotency_key VARCHAR(100) NOT NULL UNIQUE,
    claim_sync_pending BOOLEAN NOT NULL DEFAULT FALSE,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    processed_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_payments_customer_id ON payments(customer_id);
CREATE INDEX idx_payments_status ON payments(payment_status);

CREATE TABLE payment_attempts (
    id VARCHAR(64) PRIMARY KEY,
    payment_id VARCHAR(64) NOT NULL,
    attempt_number INT NOT NULL,
    status VARCHAR(30) NOT NULL,
    failure_reason VARCHAR(500),
    attempted_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_attempt_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE
);

CREATE INDEX idx_payment_attempts_payment_id ON payment_attempts(payment_id);
