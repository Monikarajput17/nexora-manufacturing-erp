# Nexora Manufacturing ERP

A self-hosted manufacturing operations web application built with **React 18, Vite 8, Tailwind CSS 3, Node.js 22, Express 4, and MongoDB (Mongoose 9)**.

It includes:
- **Deployable full-stack workflows** backed by MongoDB with JWT (`HS256`) authentication, `bcryptjs` hashing, 8-role RBAC, Zod validation, Helmet headers, and rate limiting.
- **Built-in synthetic demo dataset** (*Nexora Industrial Works*, Pune, India) and an optional **Simulated Offline Preview** mode so buyers can evaluate the UI without a backend running.

> **Marketplace Compliance & Scope Notice:** This software does **not** include live banking/payment APIs, statutory payroll processing/filing, biometric attendance hardware sync, GSTN/e-Way Bill portal filing, or live shop-floor PLC/IoT hardware integrations. Every simulated or unimplemented external integration is explicitly labeled in the UI, API responses, and documentation. See [`CODESTER_LISTING.md`](./CODESTER_LISTING.md) and [`BUYER_DEMO_PACK/LIMITATIONS_AND_SIMULATIONS.md`](./BUYER_DEMO_PACK/LIMITATIONS_AND_SIMULATIONS.md).

---

## Implemented Modules (12 Screens)

| Module | Status | Notes |
| --- | --- | --- |
| **Executive Dashboard** | Deployable + Simulated Widgets | Real KPIs from MongoDB; 6-month revenue/cost chart (`Simulated Trend Series`) & shop-floor OEE/temp cards (`Simulated Shop-Floor Telemetry`) are static synthetic data. |
| **Inventory** | Deployable | Create & edit SKUs, multi-warehouse filtering (`WH-CHK-01`, `WH-BHS-01`, `WH-FG-01`, `WH-QA-01`), stock adjustments (`IN`/`OUT`/`ADJ`) with negative-stock guard, valuation, reorder alerts, and per-item **Stock Movement Ledger**. |
| **Procurement** | Deployable | Create & edit suppliers, create POs, update PO status (`draft`/`pending`/`approved`/`in-transit`/`cancelled`), delete unreceived/cancelled POs, and post GRNs that validate items, prevent duplicate/cancelled receipts, increment stock, log movements, and update vendor YTD spend. |
| **Production Planning** | Deployable | Schedule work orders, hold/resume, inspect **BOM Material Requirements (MRP)** with shortages, and advance stages (`Planned → Machining → Assembly → Testing → Completed`). Completing a WO linked to a BOM checks stock, deducts component quantities (`OUT` movements), and adds finished goods (`IN` movement) idempotently. |
| **Bill of Materials (BOM)** | Deployable | Create & update BOM revisions, labor/process costs, unit cost roll-up, and live buildable capacity calculated against current inventory. |
| **Quality Control** | Deployable | Lot inspection logging with automatic yield calculation (`<95%` auto-flagged) and CAPA issue lifecycle (`open`, `in-progress`, `closed`). |
| **Sales & CRM** | Deployable | Create & edit customers, CRM lead pipeline (`Discovery → Won` + delete), sales orders with status updates (`quotation`, `confirmed`, `in-production`, `dispatched`), and internal invoice generation (`18%` tax line) updating customer balance & LTV. |
| **Dispatch** | Deployable + Simulated Ref | Shipment scheduling and status progression (`planned → loading → in-transit → delivered`). e-Way Bill references (`SIM-EWB-*`) are simulated locally. |
| **Finance** | Deployable (Internal Ledger) + Simulated GST | Receivables, non-cancelled PO payables, expense vouchers, and invoice status changes with **two-way** customer balance sync. **No live bank/payment API.** GST GSTR-3B box is an illustrative estimate only. |
| **HR** | Deployable (Roster/Attendance/Leave) + Estimate Payroll | Create employees, **manual** daily attendance updates (`present`, `leave`, `absent`), and leave request submission/approval. **No biometric sync or live payroll filing/disbursement.** Payroll box is a flat 12% CTC estimate only. |
| **Reports** | Deployable | Warehouse stock valuation chart and real CSV (Inventory, Work Orders) / JSON snapshot downloads. |
| **Settings** | Deployable | Edit organization & plant units (persisted in MongoDB), admin user management (register, role change, activate/deactivate), RBAC matrix, and explicit integration status disclosures. |

---

## Technical Requirements

- **Node.js `22.x`** (`22.12.0` used in CI & Netlify config) and **npm**
- **MongoDB `7.x` or `8.x`** for persistent deployment (local or MongoDB Atlas)
- Modern browser (Chrome, Edge, Firefox, Safari)

---

## Quick Start (Local Full-Stack Demo — No External MongoDB Needed)

### 1. Install dependencies
```bash
npm --prefix server ci
npm --prefix client ci
```

### 2. Copy environment files
- **macOS / Linux / Git Bash / PowerShell:**
  ```bash
  cp server/.env.example server/.env
  cp client/.env.example client/.env
  ```
- **Windows `cmd.exe`:**
  ```cmd
  copy server\.env.example server\.env
  copy client\.env.example client\.env
  ```

### 3. Enable local ephemeral MongoDB (optional for evaluation)
In `server/.env`:
```env
NODE_ENV=development
ENABLE_DEMO_LOGIN=true
USE_EPHEMERAL_DB=true
```
Validate config:
```bash
npm run check:env
```

### 4. Start backend & frontend
```bash
npm run dev:server   # http://localhost:5050
npm run dev:client   # http://localhost:5174
```
Open `http://localhost:5174` and use **Safe Demo Login** to sign in as any of the 8 synthetic roles.

*(To evaluate purely in the browser without starting `server/`, run only `npm run dev:client` and click **Safe Demo Login → Launch Preview**.)*

---

## Persistent Database Setup & Production Deployment

### 1. Server Environment (`server/.env`)
```env
NODE_ENV=production
PORT=5050
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/nexora_erp
JWT_SECRET=<at-least-32-random-characters>
JWT_EXPIRES=4h
CLIENT_ORIGIN=https://your-frontend.example.com
ENABLE_DEMO_LOGIN=false
USE_EPHEMERAL_DB=false
```
Generate a strong `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
- `CLIENT_ORIGIN` accepts a single URL or comma-separated exact origins for CORS.
- When `NODE_ENV=production`, startup **fails fast** if `JWT_SECRET` is missing, weak, or `< 32` characters, and **forcibly disables** `/api/auth/demo-login` and `/api/auth/demo-personas` (`403 DEMO_DISABLED`).

### 2. Optional Initial Seed
If you want sample records loaded into your MongoDB database:
```bash
# Set DEMO_SEED_PASSWORD in server/.env so you know the seeded login password
npm run seed
```
*(In production, create your real admin account and change or remove any seeded demo accounts.)*

### 3. Backend Startup
```bash
npm --prefix server ci --omit=dev
npm --prefix server start
```
Verify health at `GET /api/health` (`status: "ok"`).

### 4. Frontend Build & Static Hosting
Set `VITE_API_URL` in `client/.env` (or your static host's build env vars) **before** building:
```env
VITE_API_URL=https://your-api.example.com/api
```
Build:
```bash
npm run build
```
Publish `client/dist/` to Nginx, Caddy, Netlify (`netlify.toml` + `client/public/_redirects` included), or Vercel (`client/vercel.json` included) with SPA fallback rewriting `/* → /index.html (200)`.

---

## Troubleshooting

- **Netlify / Vercel shows 404 on homepage or refresh:** Confirm build base directory is `client`, build command is `npm run build`, publish directory is `dist`, and SPA rewrite `/* → /index.html 200` is active.
- **CORS error in browser:** Ensure `CLIENT_ORIGIN` in `server/.env` matches the exact frontend origin (scheme + host + port, no trailing slash).
- **Server exits on startup with `JWT_SECRET` error:** In production mode, set a random `JWT_SECRET` of at least 32 characters.
- **`MONGO_URI` connection timeout:** Verify MongoDB is running and reachable from the server host (check Atlas IP allowlist and credentials).
- **Frontend shows "Backend API offline":** Confirm the backend is running on `VITE_API_URL` and `GET /api/health` returns `200`, then rebuild the frontend if `VITE_API_URL` changed.
- **`npm ci` slow in CI/local due to `mongodb-memory-server`:** Set `MONGOMS_DISABLE_POSTINSTALL=1` when installing only to lint or run against an external MongoDB instance.
- **Insufficient BOM stock on Work Order completion:** Open the **MRP** modal on the Work Order row to view missing component SKUs and quantities, then adjust stock or post a GRN before completing the WO.

---

## Verification Commands

```bash
npm run check:env
npm run lint
npm --prefix server run test:coverage
npm --prefix client run test:coverage
npm run build
npm --prefix server audit --audit-level=moderate
npm --prefix client audit --audit-level=moderate
```

See [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) and [`DEPENDENCY_LICENSES.md`](./DEPENDENCY_LICENSES.md) for architecture and third-party license details.
