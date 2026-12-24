# InsureFlow Backend Architecture

## High-Level System Diagram

```mermaid
flowchart LR
    Client["Future React + TS Frontend"] --> GW["API Gateway (8080)\nReactive WebFlux + CORS\nBlocks /internal/**"]

    GW -->|lb://USER-SERVICE| US["user-service (8081)"]
    GW -->|lb://POLICY-SERVICE| PS["policy-service (8082)"]
    GW -->|lb://CLAIM-SERVICE| CS["claim-service (8083/8084)"]
    GW -->|lb://DOCUMENT-SERVICE| DS["document-service (8085)"]
    GW -->|lb://REVIEW-SERVICE| RS["review-service (8086)"]
    GW -->|lb://PAYMENT-SERVICE| PAY["payment-service (8087)"]

    CS -->|OpenFeign| PS
    DS -->|OpenFeign| CS
    RS -->|OpenFeign| CS
    RS -->|OpenFeign| PS
    RS -->|OpenFeign| DS
    RS -->|OpenFeign| PAY
    PAY -->|OpenFeign| CS

    DS -->|AWS SDK v2| S3["Private Amazon S3 Bucket"]

    US --> DB1[("insureflow_user_db")]
    PS --> DB2[("insureflow_policy_db")]
    CS --> DB3[("insureflow_claim_db")]
    DS --> DB4[("insureflow_document_db")]
    RS --> DB5[("insureflow_review_db")]
    PAY --> DB6[("insureflow_payment_db")]

    US -.->|Spring Session| REDIS[("Redis\nSessions + Officer Cache")]
    RS -.->|Cache-Aside TTL 45s| REDIS
    GW -.->|WebSession| REDIS

    CS -.-> EUREKA["Eureka Discovery (8761)"]
    PS -.-> EUREKA
    US -.-> EUREKA
    DS -.-> EUREKA
    RS -.-> EUREKA
    PAY -.-> EUREKA
    GW -.-> EUREKA

    OTEL["OTel Collector (4318)"] --> JAEGER["Jaeger UI (16686)"]
    PROM["Prometheus (9090)"] --> GRAFANA["Grafana (3001)"]
```

## Shared Session Architecture (Reactive Gateway + Servlet Microservices)

1. Customers, Review Officers, and Admins log in via `POST /api/auth/login` (routed through `api-gateway` to `user-service`).
2. `user-service` verifies the BCrypt password hash against `insureflow_user_db`, invalidates any prior session (session fixation protection), and creates a `UsernamePasswordAuthenticationToken` using only standard JDK + Spring Security classes (`String` user ID principal + `SimpleGrantedAuthority("ROLE_<ROLE>")`).
3. `Spring Session Data Redis` stores the session under namespace `insureflow:session` and issues the `INSUREFLOW_SESSION` cookie (`HttpOnly=true`, `SameSite=Lax`, `Path=/`, `useBase64Encoding=false`).
4. Disabling Base64 cookie encoding on servlet `DefaultCookieSerializer` ensures that reactive `api-gateway` (`CookieWebSessionIdResolver`) and all six Spring MVC microservices read the exact same raw session key in Redis.
5. `api-gateway` strips any spoofed `X-Internal-Service-Token`, `X-User-Id`, `X-User-Role`, or `X-User-Email` headers from incoming client requests and forwards the `Cookie` header to downstream services, which each enforce Spring Security authorization independently.

## Redis Key Separation

- **Login Sessions**: stored under `insureflow:session:*`.
- **Officer Dashboard Cache-Aside**: stored by `review-service` under `officer:dashboard:summary`, `officer:dashboard:policy-pending`, `officer:dashboard:document-pending`, and `officer:dashboard:approval-pending` with a 45-second TTL. Clearing dashboard cache keys never touches `insureflow:session:*`.
