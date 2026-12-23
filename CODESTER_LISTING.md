# Codester Marketplace Listing — Nexora Manufacturing ERP

> Strictly aligned with the verified, deployable source code. No unimplemented or simulated integrations are advertised as live features.

---

## 1. Product Title
**Nexora Manufacturing ERP — Self-Hosted React, Node.js & MongoDB Operations App**

*(Alternative short title: **Nexora Manufacturing Operations & Inventory ERP (MERN)**)*

---

## 2. Short Description
A self-hosted manufacturing operations web application built with **React 18, Vite 8, Tailwind CSS 3, Node.js 22, Express 4, and MongoDB/Mongoose 9**. Includes deployable modules for inventory, procurement/GRN, BOM-linked production work orders, quality/CAPA, sales/CRM, internal invoicing, dispatch tracking, HR/attendance, RBAC authentication, and CSV/JSON exports—with a clearly labeled synthetic demo dataset and simulated offline preview mode.

---

## 3. Detailed Product Description

**Nexora Manufacturing ERP** is a full-stack, self-hosted JavaScript web application tailored for small and mid-sized discrete manufacturers. It provides working, database-backed workflows for core plant operations using **Node.js 22, Express 4, MongoDB (Mongoose 9), and React 18**.

This package includes **both**:
1. **A deployable Express + MongoDB REST API and React frontend** with JWT (`HS256`) authentication, `bcryptjs` password hashing, 8-role RBAC enforcement, Zod request validation, Helmet security headers, and rate limiting.
2. **A built-in synthetic evaluation dataset (`Nexora Industrial Works`, Pune)** and an optional **Simulated Offline Preview** mode so buyers can evaluate the interface in a browser without connecting a backend.

### Important Transparency Disclosure (What Is NOT Live)
To ensure buyers know exactly what they can deploy out of the box, this software **does not** include external live API integrations:
- **Banking & Payment Gateways:** Not implemented. Marking an invoice `paid` updates internal MongoDB invoice and customer balance records only.
- **Automated Payroll Processing / Statutory Filing:** Not implemented. The HR module shows an illustrative monthly CTC summary using a flat 12% deduction estimate only (no PF, ESI, PT, TDS filing, or bank salary disbursement).
- **Biometric Attendance Hardware:** Not implemented. Employee attendance statuses (`present`, `leave`, `absent`) are updated manually.
- **Live Shop-Floor PLC / IoT / OPC-UA / MQTT Telemetry:** Not implemented. The dashboard telemetry cards display static synthetic OEE/temperature figures clearly badged **Simulated**.
- **GSTN / e-Way Bill Government Portal Sync:** Not implemented. The Finance GST snapshot is an illustrative calculation (`18%` output GST / estimated input credit), and Dispatch generates local `SIM-EWB-*` reference strings only.

---

## 4. Verified Feature List

### Deployable Database-Backed Workflows (Express + MongoDB)
- **Authentication & RBAC (8 Roles):** Email/password login (`bcryptjs`), HS256 JWT with issuer/audience checks, admin-only user registration, role changes, account activation/deactivation, and `403 Forbidden` enforcement on protected routes. Roles: `admin`, `plant_manager`, `inventory_manager`, `qa_lead`, `finance_officer`, `sales_exec`, `hr_manager`, `viewer`.
- **Inventory Management:** Create and **edit** SKUs (`raw`, `component`, `consumable`, `finished`), search/filter by type and warehouse (`WH-CHK-01`, `WH-BHS-01`, `WH-FG-01`, `WH-QA-01`), manual stock adjustments (`IN`, `OUT`, `ADJ`) with negative-stock prevention, reorder alerts, stock valuation roll-up, and per-item **Stock Movement Ledger**.
- **Procurement & GRN:** Create and **edit** supplier records, create purchase orders with multi-line support, manage PO statuses (`draft`, `pending`, `approved`, `in-transit`, `cancelled`), delete unreceived/cancelled POs, and post **Goods Receipt Notes (GRN)** that validate referenced items, block duplicate/cancelled GRNs, increment inventory, write ledger entries, and update vendor YTD spend.
- **Bill of Materials (BOM):** Create and update BOM revisions, labor/process cost allocation, automated unit cost roll-up, and live buildable-unit calculation against current inventory stock.
- **Production Planning (Work Orders + BOM Material Check):** Schedule work orders, place on hold/resume, inspect **BOM Material Requirements (MRP)** with stock shortage checks, and advance stages (`Planned → Machining → Assembly → Testing → Completed`). When a linked BOM exists and stock is sufficient, completion deducts component quantities (`OUT` ledger entries) and adds finished goods to stock (`IN` ledger entry) idempotently; insufficient stock returns a clear error with exact shortages.
- **Quality Control & CAPA:** Log lot inspections with automatic yield calculation (`<95%` auto-flagged) and manage CAPA records (`open`, `in-progress`, `closed`).
- **Sales & CRM:** Create and **edit** customers, manage CRM leads (`Discovery → Qualified → Proposal → Negotiation → Won` + delete), create sales orders, update SO statuses (`quotation`, `confirmed`, `in-production`, `dispatched`), and generate internal invoices (`18%` tax line) linked to customer balance & LTV.
- **Dispatch Tracking:** Create outbound shipments and advance status (`planned → loading → in-transit → delivered`). *(Note: e-Way Bill references are local simulated `SIM-EWB-*` codes.)*
- **Internal Finance Records:** View open receivables, open non-cancelled PO payables, record/delete expense vouchers, and update invoice statuses (`draft`, `sent`, `partial`, `paid`, `overdue`) with automatic **two-way customer balance adjustment** (reversing `paid → sent` restores outstanding balance). *(No external banking API.)*
- **HR & Leave Management:** Create employees, **manually update attendance status** (`present`, `leave`, `absent`, reflected on Dashboard), submit leave requests with date validation, and approve/reject leaves. *(Payroll box is an illustrative flat 12% CTC estimate only.)*
- **Reports & Exports:** Warehouse stock valuation bar chart and real client-side **CSV** (Inventory, Work Orders) and **JSON** snapshot downloads.
- **Settings:** Edit organization details and manufacturing plant units (persisted in MongoDB), inspect RBAC matrix, and view explicit integration status disclosures (`Simulated` / `Not Implemented`).

### Clearly Labeled Simulated / Demo-Only Elements
- 6-month Revenue vs. Cost chart (`Simulated Trend Series`)
- Shop-floor OEE & spindle temperature cards (`Simulated Shop-Floor Telemetry`)
- e-Way Bill reference generator (`SIM-EWB-*`)
- Illustrative GSTR-3B tax summary (`Simulated GST Calculation`)
- Flat 12% monthly CTC deduction estimate (`Simulated Payroll Run`)
- Optional in-browser **Simulated Offline Preview** mode (volatile React state when no backend is running)

---

## 5. Technical Requirements
- **Node.js:** `22.x` (`22.12.0` verified in CI)
- **Package Manager:** `npm` (bundled with Node.js 22)
- **Database:** MongoDB `7.x` or `8.x` (`18` Mongoose schemas; local or MongoDB Atlas / managed MongoDB)
- **Frontend Stack:** React `18.3`, Vite `8.4`, Tailwind CSS `3.4`, React Router `7.18`, Recharts `2.15`, Lucide React
- **Backend Stack:** Express `4.21`, Mongoose `9.13`, Zod `4.6`, JSON Web Token `9.0`, bcryptjs `2.4`, Helmet `8.0`, express-rate-limit `7.4`
- **Browser:** Modern evergreen browser (Chrome, Edge, Firefox, Safari)

---

## 6. Buyer Installation Instructions (Deployable Setup)
1. Extract the package archive and enter the project folder.
2. Install dependencies:
   ```bash
   npm --prefix server ci
   npm --prefix client ci
   ```
3. Configure environment files:
   - Copy `server/.env.example` → `server/.env`
   - Copy `client/.env.example` → `client/.env`
   - Set `MONGO_URI` to your MongoDB connection string.
   - Set a strong random `JWT_SECRET` (`>= 32` characters in production):
     ```bash
     node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
     ```
   - Set `CLIENT_ORIGIN` to your exact frontend HTTPS origin(s) (comma-separated if multiple).
   - Set `ENABLE_DEMO_LOGIN=false` and `NODE_ENV=production` for live deployment (server enforces disabling demo endpoints in production).
4. Optional — seed sample synthetic data for initial evaluation:
   ```bash
   # Optionally set DEMO_SEED_PASSWORD in server/.env first
   npm run seed
   ```
5. Build the frontend:
   ```bash
   npm run build
   ```
6. Start the backend API:
   ```bash
   npm --prefix server start
   ```
7. Serve `client/dist/` from any static host (Nginx, Caddy, Netlify, Vercel) with SPA fallback (`/* → /index.html 200`), ensuring `VITE_API_URL` in `client/.env` points to your deployed API URL (`https://your-api.example.com/api`) **before** running `npm run build`.

---

## 7. Demo Instructions
- **Local Full-Stack Demo (no local MongoDB install needed):**
  Set `USE_EPHEMERAL_DB=true` and `ENABLE_DEMO_LOGIN=true` in `server/.env` (`NODE_ENV=development`), start `npm run dev:server` and `npm run dev:client`, open `http://localhost:5174`, and use **Safe Demo Login** to pick any of the 8 synthetic roles.
- **Offline Preview Mode (UI evaluation only, resets on reload):**
  Run `npm --prefix client run dev` (or deploy `client/dist` statically) without a backend API and click **Safe Demo Login → Launch Preview**.

---

## 8. External Integration Limitations & Security Notes
- No live banking, payment, payroll, biometric, GST portal, e-Way Bill, or PLC/IoT APIs are bundled. Buyers wishing to connect third-party services must implement their own provider adapters and obtain provider credentials.
- No hardcoded passwords, API keys, or secrets are committed in the source code.
- Production mode (`NODE_ENV=production`) fails fast if `JWT_SECRET` is missing/weak (`< 32` chars) and forcibly disables `/api/auth/demo-login` and `/api/auth/demo-personas` (`403 DEMO_DISABLED`).
- Both `server` and `client` dependency trees report **`0 vulnerabilities`** via `npm audit --audit-level=moderate` (verified 2026-12-23 after upgrading dev-only `jsdom` to `^27.4.0` → patched `parse5@8.1.1`).

---

## 9. Licensing & Third-Party Notices
- **Software License:** Governed by the proprietary commercial license in `LICENSE.txt` (copyright retained by `Monikarajput17`; permits authorized buyer deployment under the license purchased through Codester; prohibits unauthorized redistribution, resale, or sublicensing).
- **Third-Party Open-Source Dependencies:** All direct and transitive third-party packages remain governed by their own respective licenses, documented in `DEPENDENCY_LICENSES.md` (zero GPL, AGPL, or UNLICENSED packages flagged).
- Note: `recharts@2.x` and `eslint@9.x` (client) emit npm deprecation notices; no runtime license or security audit blockers exist.
