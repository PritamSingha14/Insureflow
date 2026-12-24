-- Creates all 6 independent PostgreSQL databases for InsureFlow microservices.
-- Each microservice owns only its own database (no cross-database foreign keys).

SELECT 'CREATE DATABASE insureflow_user_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'insureflow_user_db')\gexec

SELECT 'CREATE DATABASE insureflow_policy_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'insureflow_policy_db')\gexec

SELECT 'CREATE DATABASE insureflow_claim_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'insureflow_claim_db')\gexec

SELECT 'CREATE DATABASE insureflow_document_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'insureflow_document_db')\gexec

SELECT 'CREATE DATABASE insureflow_review_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'insureflow_review_db')\gexec

SELECT 'CREATE DATABASE insureflow_payment_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'insureflow_payment_db')\gexec
