# BUYER DEMO PACK — NEXORA MANUFACTURING ERP DEMO

Welcome to the evaluation package for **NEXORA MANUFACTURING ERP DEMO**, an independent demonstration ERP built for the fictional manufacturer **Nexora Industrial Works** (Pune, India).

> **Scope & Evaluation Notice:** The application ships with a **deployable Express + MongoDB backend** and a synthetic demo dataset (*Nexora Industrial Works*, Pune) plus an optional **Simulated Offline Preview** mode. It does **not** connect to live banking/payment APIs, statutory payroll filing, biometric hardware, GST/e-Way Bill portals, or shop-floor PLC/IoT hardware.

## Documents Included

| Document | Audience | Purpose |
| --- | --- | --- |
| [Buyer Demo Guide](./BUYER_DEMO_GUIDE.md) | Evaluators & Product Stakeholders | Safe Demo Login instructions, 8 RBAC roles, and a guided 10-minute end-to-end synthetic walkthrough |
| [Feature Overview](./FEATURE_OVERVIEW.md) | Business & Operations Evaluators | Capability breakdown across all 12 ERP modules |
| [Architecture & Security Overview](./ARCHITECTURE_AND_SECURITY.md) | Technical & InfoSec Reviewers | Stack, REST API surface, Mongoose schema design, RBAC matrix, and validation controls |
| [Known Limitations & Simulated Features](./LIMITATIONS_AND_SIMULATIONS.md) | Compliance, Legal & Technical Reviewers | Explicit disclosure of simulated subsystems, evaluation scope, and non-production boundaries |

## Quick Launch (Isolated Local Demo)

From the project root directory:
- **Install dependencies:**
  ```bash
  npm --prefix server ci
  npm --prefix client ci
  ```
- **Terminal 1 (API + Ephemeral Seeded MongoDB):**
  ```powershell
  $env:USE_EPHEMERAL_DB="true"; $env:PORT="5050"; $env:CLIENT_ORIGIN="http://localhost:5174"; node server\src\server.js
  ```
- **Terminal 2 (React + Vite Client):**
  ```powershell
  npm --prefix client run dev -- --port 5174 --strictPort
  ```
- Open `http://localhost:5174` and sign in via **Safe Demo Login**.

> Note: Production deployments must use a persistent MongoDB instance, set `NODE_ENV=production`, `ENABLE_DEMO_LOGIN=false`, and a strong `JWT_SECRET` (`>= 32` characters). See `README.md` for full setup and troubleshooting instructions.
