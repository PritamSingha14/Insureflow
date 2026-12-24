-- Initial schema for Document Service (insureflow_document_db)
CREATE TABLE documents (
    id VARCHAR(64) PRIMARY KEY,
    claim_id VARCHAR(64) NOT NULL,
    customer_id VARCHAR(64) NOT NULL,
    document_type VARCHAR(40) NOT NULL,
    original_file_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    s3_bucket VARCHAR(120) NOT NULL,
    s3_object_key VARCHAR(500) NOT NULL UNIQUE,
    file_size BIGINT NOT NULL,
    checksum VARCHAR(128) NOT NULL,
    verification_status VARCHAR(40) NOT NULL,
    uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_documents_claim_id ON documents(claim_id);
CREATE INDEX idx_documents_customer_id ON documents(customer_id);

CREATE TABLE document_verifications (
    id VARCHAR(64) PRIMARY KEY,
    document_id VARCHAR(64) NOT NULL,
    claim_id VARCHAR(64) NOT NULL,
    officer_id VARCHAR(64) NOT NULL,
    status VARCHAR(40) NOT NULL,
    remarks VARCHAR(500),
    verified_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_doc_verification_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

CREATE INDEX idx_doc_verifications_document_id ON document_verifications(document_id);
CREATE INDEX idx_doc_verifications_claim_id ON document_verifications(claim_id);
