# NEXORA MANUFACTURING ERP DEMO

An independent, clean-room manufacturing ERP demonstration application built for the fictional **Nexora Industrial Works** (Pune, India — precision fluid-control valves, pneumatic actuators, and hydraulic manifolds).

> **Notice on Ownership & Licensing:** This workspace was built independently from scratch. No source code, branding, assets, or datasets from any third-party or employer repository were copied. A distribution license has intentionally **not** been selected pending explicit owner approval (`private: true`). See [`DEMO_IP_REVIEW.md`](./DEMO_IP_REVIEW.md), [`DEPENDENCY_LICENSES.md`](./DEPENDENCY_LICENSES.md), [`ARIBASE_SUBMISSION_README.md`](./ARIBASE_SUBMISSION_README.md), and [`BUYER_DEMO_PACK/README.md`](./BUYER_DEMO_PACK/README.md).

---

## Implemented ERP Modules (12 Screens)

1. **Executive Dashboard** — Valuation, active work orders, receivables, first-pass yield, revenue/cost chart (`Simulated Trend Series`), reorder alerts, and Pune plant telemetry (`Simulated Shop-Floor Telemetry`).
2. **Inventory** — Multi-warehouse SKU catalog (`WH-CHK-01`, `WH-BHS-01`, `WH-FG-01`, `WH-QA-01`), search/type/warehouse filters, SKU creation, and validated `IN`/`OUT`/`ADJ` stock movements.
3. **Procurement** — Fictional supplier directory, purchase orders, and atomic Goods Receipt Note (`Post GRN`) posting that increments stock.
4. **Production Planning** — Work order scheduling and stage advancement (`Planned → Machining → Assembly → Testing → Completed`).
5. **Bill of Materials (BOM)** — Component breakdowns, labor/process allocation, automated unit cost roll-up, and live buildable capacity calculated against current inventory.
6. **Quality Control** — Lot inspection logging with automatic yield calculation (<95% auto-flagged) and CAPA issue lifecycle management.
7. **Sales & CRM** — Fictional B2B customer accounts, sales pipeline leads, and sales order creation.
8. **Dispatch** — Shipment scheduling from Pune units, status progression, and simulated e-Way Bill references (`Simulated e-Way Bill Refs`).
9. **Finance** — Receivables, open PO payables, operating expense vouchers, invoice settlement, and simulated GSTR-3B tax summary (`Simulated GST Calculation`).
10. **HR** — Employee roster, leave request approvals/rejections, and simulated monthly payroll summary (`Simulated Payroll Run`).
11. **Reports** — Warehouse valuation chart and real CSV / JSON export downloads.
12. **Settings** — Plant configuration, RBAC permissions matrix, security posture, and simulated external connector disclosures.

---

## Simulated Features Disclosure

To keep all demo workflows safe and self-contained without connecting to external government or shop-floor systems, the following features are explicitly labeled in the UI as **Simulated**:
- **Shop-floor machine OEE & spindle temperature telemetry**
- **e-Way Bill reference generation (`SIM-EWB-*`)**
- **GSTR-3B input/output GST summary**
- **Monthly payroll summary calculation**
- **External connectors (GST Portal Sync, e-Way Bill Gateway, PLC Telemetry)**
- **Offline Simulated Preview mode** when running the Vite client without the Express + MongoDB server

---

## Quick Start

### 1. Environment Configuration
Copy `.env.example` to `.env` in both `server/` and `client/`:
```bash
# macOS / Linux / Git Bash / PowerShell:
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Validate server environment settings:
```bash
npm run check:env
```

### 2. Install & Seed (with MongoDB)
```bash
npm --prefix server ci
npm --prefix client ci
npm run seed
```
*(For local evaluation without a local MongoDB service installed, set `USE_EPHEMERAL_DB=true` in `server/.env` to auto-start and seed an ephemeral in-memory MongoDB instance in non-production environments.)*

### 3. Run Backend & Frontend
```bash
npm run dev:server   # http://localhost:5050
npm run dev:client   # http://localhost:5174
```

### 4. Safe Demo Login
- Standard email/password login validates via `bcryptjs` against seeded synthetic `.example` accounts (`POST /api/auth/login`).
- When `ENABLE_DEMO_LOGIN=true` and `NODE_ENV !== 'production'`, the Login screen also provides a **Safe Demo Login** role selector backed by `POST /api/auth/demo-login` (no passwords stored in frontend JS).
- When the backend API is offline, the Login screen offers an explicit **Launch Preview** option for **Simulated Offline Preview**.

---

## Verification Commands

```bash
npm run check:env                            # Validate environment configuration
npm run lint                                 # Run ESLint across server and client
npm --prefix server run test:coverage        # Run server tests + V8 coverage thresholds
npm --prefix client run test:coverage        # Run client tests + V8 coverage thresholds
npm run build                                # Build Vite production bundle
npm run licenses:inventory                   # Regenerate DEPENDENCY_LICENSES.md
npm --prefix server audit --audit-level=moderate
npm --prefix client audit --audit-level=moderate
```

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for system architecture, security controls, and RBAC details.
