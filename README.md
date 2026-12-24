# InsureFlow – Digital Insurance Claim Processing Platform

**InsureFlow** (*"Insurance claims. Simplified."*) is a full-stack, production-minded **digital vehicle insurance claim processing platform** built with a **Java 25 + Spring Boot microservices backend** and a **React + TypeScript frontend**. It manages the entire motor claim lifecycle—from policy eligibility checks and private Amazon S3 document uploads to officer verification, approval, and simulated payout settlement.

> **Project Status**: **Phase 1 (Microservices Backend)** and **Phase 2 (React + TypeScript Frontend)** are both implemented, integrated through the API Gateway (`http://localhost:8080`), and verified end-to-end.

---

## Introduction

### Main Purpose
The main purpose of **InsureFlow** is to replace slow, opaque, paper-heavy vehicle insurance claims with a **structured, transparent, multi-role digital workflow**. Customers can file claims online and follow every decision step in real time, Review Officers can inspect evidence and process approvals from a dedicated workspace, and Administrators can manage officer accounts and vehicle policies centrally.

### Who Is It For?
- **Policyholders (Customers)**: View active vehicle policies and remaining coverage limits, submit claims, upload accident photos and supporting documents, re-upload requested files, and track progress across **four transparent stages** (`Policy Verification` → `Document Verification` → `Approval / Rejection` → `Payment / Settlement`).
- **Review Officers**: Work from a dedicated officer portal with a cached queue dashboard, preview customer-uploaded documents securely, verify policy terms, request additional documents when evidence is incomplete, specify approved payout amounts, and trigger or retry simulated settlements.
- **Administrators**: Provision and enable/disable Review Officer accounts and create or manage customer vehicle insurance policies.

### What Problems Does It Solve?
- **"Black-Box" Claim Delays**: Instead of a single vague status, InsureFlow breaks each claim into four independent, audited stages with timestamped remarks (`ClaimStatusHistory`), so customers know exactly which stage is active or what action is needed.
- **Unsafe Document Handling**: Eliminates storing binary files in relational databases or public buckets; files are validated by size/MIME type/signature, stored in a **private Amazon S3 bucket**, and accessed strictly through short-lived, role-authorized **pre-signed URLs**.
- **Coverage Overspend & Duplicate Payouts**: Uses **7-step policy eligibility validation**, database **pessimistic row locking (`PESSIMISTIC_WRITE`)**, and **idempotency keys** so concurrent claims cannot exceed remaining policy coverage and settled claims cannot be paid twice.
- **Session Friction Across Microservices**: Bridges a **reactive Spring Cloud Gateway** with **six servlet-based Spring MVC microservices** using a unified `INSUREFLOW_SESSION` cookie backed by **Redis** (server-side sessions, zero JWTs).
- **Tight Monolith Coupling**: Enforces a strict **database-per-service** architecture (6 isolated PostgreSQL databases, zero cross-database foreign keys) connected over **OpenFeign + Netflix Eureka + Spring Cloud LoadBalancer** with internal route isolation (`/internal/**` blocked at the Gateway).

### Why Use InsureFlow?
1. **End-to-End Accountability**: Every stage transition, officer verification, document check, and payment attempt is persisted with audit history.
2. **Real Cloud & Distributed Engineering**: Uses real **Amazon S3**, **PostgreSQL 18 + Flyway**, **Redis 7**, **Spring Cloud Config & Eureka**, and **Resilience4j**—not mocked shortcuts.
3. **Production Observability Built In**: Ships pre-configured with **OpenTelemetry**, **Jaeger** (distributed trace propagation across Gateway and OpenFeign calls), **Prometheus**, and **Grafana**.
4. **Strict Role-Based Security**: Backend authorization is enforced independently by every microservice for `CUSTOMER`, `REVIEW_OFFICER`, and `ADMIN`, preventing cross-customer access or privilege escalation.

---

## Verified Technology Stack & Versions

| Layer | Technology | Selected Version |
|---|---|---|
| Language | Java (LTS Target) | **Java 25** (`--release 25`) |
| Framework | Spring Boot | **4.2.0** |
| Microservices / Cloud | Spring Cloud Release Train | **2026.0.0 (Paddington)** |
| API Gateway | Spring Cloud Gateway Server WebFlux | Managed by Spring Cloud `2026.0.0` |
| Service Discovery | Netflix Eureka Server & Client | Managed by Spring Cloud `2026.0.0` |
| Client Load Balancing | Spring Cloud LoadBalancer | Managed by Spring Cloud `2026.0.0` |
| Service Communication | Spring Cloud OpenFeign + Resilience4j | Managed by Spring Cloud `2026.0.0` |
| Security & Sessions | Spring Security + Spring Session Data Redis + BCrypt | Managed by Spring Boot `4.2.0` |
| Database & Migrations | PostgreSQL 18 + Spring Data JPA + Flyway | Flyway `12.11.0`, PostgreSQL JDBC `42.7.14` |
| Cloud Object Storage | Amazon S3 (AWS SDK for Java 2.x BOM) | **2.60.0** |
| Observability | Spring Boot OpenTelemetry + OTLP + Jaeger + Prometheus + Grafana | OTel `1.68.0`, Micrometer `1.18.0` |
| API Documentation | Springdoc OpenAPI / Swagger UI | **3.2.1** |
| Build Tool | Apache Maven | `3.10.0` |

### Java 25 Compatibility Notes
- Spring Boot `4.2.0` + Spring Cloud `2026.0.0` natively support Java 25 (and up to Java 27), bundling Byte Buddy `1.18.17` and Mockito `5.24.0` without needing `-Dnet.bytebuddy.experimental=true`.
- Spring Boot `4.2.0` uses Jackson 3 (`tools.jackson.databind`), Spring Framework 7, and modular starters (`spring-boot-starter-webmvc`, `spring-boot-starter-flyway`, `spring-boot-starter-opentelemetry`).
- Plain POJOs with explicit constructors/getters/setters are used across all services (no Lombok) for maximum readability and zero annotation-processor friction on modern JDKs.

---

## Services & Ports

| Service | Port | Database | Responsibility |
|---|---|---|---|
| `config-server` | `8888` | — | Centralized native YAML configuration |
| `discovery-server` | `8761` | — | Netflix Eureka service registry |
| `api-gateway` | `8080` | — | Reactive single entry point, CORS, `/internal/**` blocking, header sanitization |
| `user-service` | `8081` | `insureflow_user_db` | Registration, BCrypt login, Redis sessions, officer & admin management |
| `policy-service` | `8082` | `insureflow_policy_db` | Vehicle policies, 7-step claim eligibility checks, pessimistic-locked coverage usage |
| `claim-service` | `8083` (`8084` for 2nd instance) | `insureflow_claim_db` | Claim creation, 4-stage state machine, status history, customer tracking |
| `document-service` | `8085` | `insureflow_document_db` | Multipart validation, private Amazon S3 upload, pre-signed URLs, PostgreSQL metadata |
| `review-service` | `8086` | `insureflow_review_db` | Officer dashboard (Redis cache-aside), policy/doc review, approvals |
| `payment-service` | `8087` | `insureflow_payment_db` | Idempotent simulated payouts, attempt history, failure & retry handling |

---

## Startup Order

1. **PostgreSQL** (`localhost:5432`) with the 6 databases created (`infrastructure/postgres/init-dbs.sql`)
2. **Redis** (`localhost:6379`)
3. **Observability** (optional locally, included in Docker Compose): Jaeger (`16686`), OTel Collector (`4317`/`4318`), Prometheus (`9090`), Grafana (`3001`)
4. **config-server** (`8888`)
5. **discovery-server** (`8761`)
6. **6 Business Microservices** (`user-service`, `policy-service`, `claim-service`, `document-service`, `review-service`, `payment-service`)
7. **api-gateway** (`8080`)

---

## Quick Start

### 1. Build & Run All Tests
```powershell
cd backend
mvn clean test package
```

### 2. Run with Docker Compose
```powershell
copy .env.example .env
# Edit .env with your PostgreSQL password, ADMIN_BOOTSTRAP_PASSWORD, and AWS S3 variables
cd backend
mvn clean package -DskipTests
cd ../infrastructure
docker compose --env-file ../.env up --build
```

### 3. Further Documentation
- [Architecture Overview](docs/architecture.md)
- [API Documentation](docs/api-documentation.md)
- [Database Design](docs/database-design.md)
- [Service Communication & Resilience](docs/service-communication.md)
- [Local & Docker Setup Guide](docs/setup-guide.md)
- [Testing Guide](docs/testing-guide.md)
