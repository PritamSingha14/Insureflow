# InsureFlow Frontend

React 19 + TypeScript + Vite + Tailwind CSS v4 frontend for the **InsureFlow — Digital Insurance Claim Processing Platform**, consuming the Spring Cloud Gateway (`http://localhost:8080`) using Redis-backed `INSUREFLOW_SESSION` HttpOnly cookies (`withCredentials: true`).

## Technology Stack

- React 19 + TypeScript
- Vite 8 + Tailwind CSS v4
- React Router v7
- Axios (`withCredentials: true`) + TanStack Query v5
- React Hook Form + Zod
- Recharts + Framer Motion + Lucide React

## Setup & Local Execution

1. Ensure PostgreSQL, Redis, AWS S3 environment variables, and all InsureFlow backend services (Config, Discovery, API Gateway on port `8080`, and the 6 microservices) are running.
2. Verify `.env` inside `frontend/`:

```env
VITE_API_BASE_URL=http://localhost:8080
```

3. Install dependencies and start the Vite dev server on `http://localhost:5173`:

```bash
cd frontend
npm install
npm run dev
```

4. Build for production & run TypeScript verification:

```bash
npm run build
```

## Implemented Portals

- **Public**: Landing page (`/`), Customer Login (`/login`), Customer Registration (`/register`), Officer & Admin Login (`/officer/login`).
- **Customer Portal (`/customer/*`)**: Overview KPIs, My Policies + Eligibility Verification, Multi-step Claim Submission + S3 Upload (`DRAFT` & direct submit), My Claims (Table/Cards + Payment History), Four-Stage Claim Progress Tracking & Missing-Document Upload, Profile & Password Management.
- **Review Officer Portal (`/officer/*`)**: Redis-cached Dashboard + Workload Chart, Pending & Stage-filtered Queues, Two-Column Claim Review Workspace (S3 Pre-signed Previews, Policy Verification, Document Verification, Final Approval/Rejection), Simulated Payment Settlement & Failure-Retry Console, Assignments & Decision Audit History.
- **Admin Portal (`/admin/*`)**: System Summary & Distribution Chart, Officer Provisioning & Enable/Disable Controls, Policy Preloading & Status Management.

For exact backend contracts and unexposed endpoints, see [docs/frontend-api-integration.md](../docs/frontend-api-integration.md).
