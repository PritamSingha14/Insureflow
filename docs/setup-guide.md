# InsureFlow Setup Guide (Local & Docker Compose)

## Prerequisites
- **Java 25+** (or JDK 26 compiling with `--release 25`)
- **Apache Maven 3.9+** (`3.10.0` verified)
- **PostgreSQL 18** (`localhost:5432`)
- **Redis 7+** (`localhost:6379`)
- **Docker Desktop** (for running the full observability + containerized stack)
- **Amazon S3 Bucket & IAM Credentials** (for live document upload testing; unit/integration tests mock S3)

---

## Option A: Local Execution (Java / Maven)

### 1. Create PostgreSQL Databases
Run `infrastructure/postgres/init-dbs.sql` against your local PostgreSQL server:
```powershell
$env:PGPASSWORD="your_postgres_password"
psql -U postgres -h localhost -f infrastructure/postgres/init-dbs.sql
```
This creates:
- `insureflow_user_db`
- `insureflow_policy_db`
- `insureflow_claim_db`
- `insureflow_document_db`
- `insureflow_review_db`
- `insureflow_payment_db`

### 2. Start Redis & Observability (Optional Standalone or via Docker)
```powershell
cd infrastructure
docker compose up -d redis jaeger otel-collector prometheus grafana
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and export variables in your shell:
- `POSTGRES_PASSWORD=<your_postgres_password>`
- `ADMIN_BOOTSTRAP_EMAIL=admin@insureflow.local`
- `ADMIN_BOOTSTRAP_PASSWORD=<strong_admin_password>`
- `INTERNAL_SERVICE_TOKEN=<shared_internal_token>`
- `AWS_REGION=ap-south-1`
- `AWS_S3_BUCKET=<your_private_s3_bucket>`
- `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` (or AWS CLI profile / IAM role)

### 4. Start Services in Mandatory Order
1. `mvn spring-boot:run -pl config-server` (port `8888`)
2. `mvn spring-boot:run -pl discovery-server` (port `8761`)
3. Start business services (any order once Eureka is up):
   - `user-service` (`8081`)
   - `policy-service` (`8082`)
   - `claim-service` (`8083`) — optionally start a 2nd instance with `-Dspring-boot.run.arguments=--server.port=8084`
   - `document-service` (`8085`)
   - `review-service` (`8086`)
   - `payment-service` (`8087`)
4. `mvn spring-boot:run -pl api-gateway` (port `8080`)

---

## Option B: Full Docker Compose Execution

1. Build all service JARs:
   ```powershell
   cd backend
   mvn clean package -DskipTests
   ```
2. Copy `.env.example` to `.env` and populate passwords & AWS settings.
3. Launch all infrastructure, observability, and backend containers:
   ```powershell
   cd ../infrastructure
   docker compose --env-file ../.env up --build -d
   ```

### Observability & Discovery URLs
- **API Gateway**: `http://localhost:8080`
- **Eureka Dashboard**: `http://localhost:8761`
- **Jaeger Tracing UI**: `http://localhost:16686`
- **Prometheus**: `http://localhost:9090`
- **Grafana**: `http://localhost:3001` (default `admin` / `admin`)

---

## Sample Data & Known Limitations
- `policy-service` Flyway migration `V2__seed_sample_policies.sql` preloads `POL1001` for `USR101` (`₹5,00,000` total coverage, `₹1,00,000` prior usage, `₹4,00,000` available) and `POL1002` (`EXPIRED`).
- Bootstrap Admin is created automatically by `user-service` when `ADMIN_BOOTSTRAP_PASSWORD` is provided.
- **Known Limitation**: Live Amazon S3 upload/pre-signed download requires valid `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY` (or IAM role) and an existing private S3 bucket; automated tests mock `S3Client`/`S3Presigner`.
