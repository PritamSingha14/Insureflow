# InsureFlow – Digital Insurance Claim Processing Platform (Backend)

A production-minded, Java 25 + Spring Boot microservices backend for digital vehicle insurance claim submission, document upload to Amazon S3, officer verification, approval, and simulated settlement.

> **Project Phase Status**: **Phase 1 (Complete Backend)** is implemented and tested. **Phase 2 (React + TypeScript Frontend)** has intentionally not been started yet.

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
