# Codester Final Rejection Compliance Report — Nexora Manufacturing ERP

**Audit Date:** 2026-12-23  
**Package Path:** `C:\Users\admin\.gemini\antigravity\scratch\nexora-manufacturing-erp-codester-v1.0.zip`  
**Verdict:** **Package & listing copy aligned with deployable code — READY for manual review & resubmission once fresh Codester screenshots are captured.** *(No GitHub push, live Netlify modification, or Codester submission performed.)*

---

## 1. Original Codester Rejection Reason
> "The listing presents a complete manufacturing ERP, while the package describes a demonstration with simulated banking, payroll and shop-floor integrations. Please align the product and listing with the workflows a buyer can actually deploy."

---

## 2. Every Correction Made (Across Source, UI, Docs & Packaging)

### A. Listing & Documentation Alignment (Eliminated Stale/Unsupported Claims)
- **`CODESTER_LISTING.md`:** Removed "complete manufacturing ERP" positioning; framed accurately as a **self-hosted React, Node.js & MongoDB manufacturing operations app**; explicitly listed what is **not** live (banking/payment APIs, statutory payroll/filing, biometric hardware, PLC/IoT hardware, GSTN/e-Way Bill portals); updated MongoDB schema count to `18`, audit result to `0 vulnerabilities`, and license section to reference `LICENSE.txt` + `DEPENDENCY_LICENSES.md`.
- **`BUYER_DEMO_PACK/ARCHITECTURE_AND_SECURITY.md`:** Fixed outdated stack versions (`Vite 5 → 8`, `React Router 6 → 7`, `Mongoose 8 → 9`, `Zod 3 → 4`, `17 → 18` schemas), updated rate-limiting/CORS notes, updated test counts (`14 → 30` server, `4 → 11` client), and removed stale `"No distribution license has been applied"` wording.
- **`BUYER_DEMO_PACK/FEATURE_OVERVIEW.md`:** Replaced `"real-time buildable unit capacity"` with `"on-demand buildable unit capacity calculated from current inventory"`, added explicit Status column (`Deployable` / `Simulated`), and documented all newly implemented workflows.
- **`BUYER_DEMO_PACK/BUYER_DEMO_GUIDE.md`:** Added walkthrough steps for Work Order **MRP** material checks, **two-way invoice balance updates**, and **manual HR attendance**.
- **`BUYER_DEMO_PACK/LIMITATIONS_AND_SIMULATIONS.md`:** Replaced `"Non-Production Demo Status"` heading with `"Scope & Evaluation Dataset Notice"`, added explicit `Not Implemented` rows for Bank/Payment APIs and Biometric Attendance, updated bundle size (`744.06 kB` / `202.51 kB` gzip), and replaced stale `"No Distribution License Selected"` with `LICENSE.txt` reference.
- **`BUYER_DEMO_PACK/README.md`:** Removed stale local path (`F:\nexora-manufacturing-demo`) and aligned evaluation notice.
- **`docs/ARCHITECTURE.md`:** Updated to `18` Mongoose collections, `codeGen.js`, global `/api` + `/api/auth` rate limiting, `30` server / `11` client tests, and `jsdom@27.4.0`.
- **`package.json`, `server/package.json`, `client/package.json`:** Updated `"description"` fields to accurately describe the self-hosted operations app with optional synthetic demo dataset.
- **`README.md`:** Rewritten with truthful module status matrix, cross-platform install (`cp`/`copy`), persistent MongoDB production deployment guide, demo instructions, and troubleshooting.

### B. Source Code & Workflow Fixes (Previously Completed & Re-Verified)
- **Inventory:** Added `PATCH /api/inventory/:id` + Edit SKU modal; fixed offline `ADJ` signed adjustment bug; stopped logging zero-qty `INIT-ENTRY`; tracked real per-item movements in offline preview.
- **Procurement & GRN:** Added `PATCH /api/procurement/vendors/:id` + Edit Supplier modal, `PATCH /api/procurement/orders/:id/status` + PO status dropdown (`cancelled` supported), atomic pre-check before GRN mutations, blocked GRN on cancelled POs, and updated vendor spend in offline mode.
- **Production & BOM:** Added `GET /api/production/work-orders/:id/materials` + **MRP** modal; completing a WO with a linked BOM verifies stock (`400 INSUFFICIENT_MATERIALS` on shortage), deducts components (`OUT` movements), and adds finished goods (`IN` movement) idempotently.
- **Sales & CRM:** Added `PATCH /api/sales/customers/:id` + Edit Customer modal, SO status selector in UI, and `customer.ltv` increment on invoice creation.
- **Finance:** Fixed two-way `customer.outstandingBalance` sync on invoice reversal (`paid → sent`/`partial`/`overdue`), excluded cancelled POs from payables, and added explicit **Manual Internal Ledger Only** banner + `bankIntegration.connected: false` API field.
- **HR:** Added `PATCH /api/hr/employees/:id` + manual attendance selector (`present`/`leave`/`absent`), and clarified payroll card is an **Estimated Monthly CTC Summary (Flat 12% Deduction Estimate)**.
- **Security & Ops:** Added `server/src/utils/codeGen.js` (`crypto.randomInt` + hex suffix), comma-separated `CLIENT_ORIGIN` CORS, global `/api` rate limiter (`600/15m`), `integrations` status block on `GET /api/health`, fixed Mongoose 9 `new: true` deprecation warning in `settings.js`, and added `netlify.toml` + `client/public/_redirects`.
- **Dependencies:** Upgraded client dev-only `jsdom` (`25.0.1 → ^27.4.0`, resolving patched `parse5@8.1.1`) without forcing `jsdom@31`.

### C. Licensing
- Created root **`LICENSE.txt`** (proprietary commercial license retaining ownership with `Monikarajput17`, honoring Codester buyer license tiers, prohibiting unauthorized redistribution/resale/sublicensing, and preserving third-party open-source licenses).
- Updated `scripts/generate-license-inventory.mjs` and regenerated **`DEPENDENCY_LICENSES.md`** (`0` restricted GPL/AGPL/UNLICENSED flags).

---

## 3. Remaining Limitations & Simulated / Unimplemented Features

| Category | Feature | Actual Status | Disclosure Locations |
| --- | --- | --- | --- |
| Simulated | 6-month Revenue vs. Cost chart | Static synthetic series | `DashboardPage.jsx`, `README.md`, `CODESTER_LISTING.md`, `LIMITATIONS_AND_SIMULATIONS.md` |
| Simulated | Shop-floor OEE & spindle temperature cards | Static synthetic telemetry | `DashboardPage.jsx`, `/api/health`, `SettingsPage.jsx`, docs |
| Simulated | Dispatch e-Way Bill references (`SIM-EWB-*`) | Local generated demo strings | `DispatchPage.jsx`, `/api/health`, `SettingsPage.jsx`, docs |
| Simulated | Finance GSTR-3B tax summary | Illustrative 18% / est. credit calc | `FinancePage.jsx`, `/api/finance/summary`, docs |
| Simulated | HR Monthly Payroll Run | Flat 12% CTC estimate only | `HrPage.jsx`, `/api/hr/employees`, `/api/health`, docs |
| Simulated | Offline Preview Mode | Volatile in-browser React state | `LoginPage.jsx`, `AppShell.jsx`, `README.md`, docs |
| Not Implemented | Live Banking / Payment Gateways | No external API | `FinancePage.jsx`, `/api/finance/summary`, `/api/health`, `SettingsPage.jsx`, docs |
| Not Implemented | Statutory Payroll Processing / Filing | No PF/ESI/PT/TDS/disbursement | `HrPage.jsx`, `/api/hr/employees`, `/api/health`, docs |
| Not Implemented | Biometric Attendance Hardware | Manual status dropdown only | `HrPage.jsx`, `/api/health`, `SettingsPage.jsx`, docs |
| Not Implemented | Live PLC / IoT / OPC-UA / MQTT Hardware | No hardware integration | `DashboardPage.jsx`, `/api/health`, `SettingsPage.jsx`, docs |
| Not Implemented | Live GSTN / NIC e-Way Bill Portal API | No portal API | `FinancePage.jsx`, `DispatchPage.jsx`, `SettingsPage.jsx`, docs |
| Scope | Single-tenant synthetic seed dataset | Single company (`Nexora Industrial Works`) | `LIMITATIONS_AND_SIMULATIONS.md` |
| Tech Debt | Single client JS bundle (`744.06 kB` / `202.51 kB` gzip) | Advisory only (not a blocker) | Vite build output |
| Tech Debt | `recharts@2.x` / `eslint@9.x` npm deprecation warnings | Non-vulnerable advisories | `npm ci` output |

---

## 4. Feature-to-Source-Code Evidence Matrix

| Advertised Feature | Source Files | Status | Test Evidence | Buyer Deployable? |
| --- | --- | :---: | --- | :---: |
| Auth (Login, bcrypt, HS256 JWT, 8-role RBAC, user admin) | `server/src/routes/auth.js`, `middleware/auth.js`, `models/User.js`, `SettingsPage.jsx` | **A** | `api.test.js`, `security-edges.test.js`, `api-workflows.test.js`, `modules.test.jsx` | **Yes** |
| Inventory CRUD, edit, adjust, ledger, valuation, alerts | `server/src/routes/inventory.js`, `models/InventoryItem.js`, `models/StockMovement.js`, `InventoryPage.jsx` | **A** | `api.test.js`, `api-workflows.test.js`, `modules.test.jsx`, live HTTP smoke | **Yes** |
| Procurement vendors (create/edit), PO status, GRN → stock + ledger + spend | `server/src/routes/procurement.js`, `models/Vendor.js`, `models/PurchaseOrder.js`, `ProcurementPage.jsx` | **A** | `api.test.js`, `api-workflows.test.js`, `security-edges.test.js`, `modules.test.jsx` | **Yes** |
| BOM create/update, cost roll-up, buildable qty | `server/src/routes/bom.js`, `models/Bom.js`, `BomPage.jsx` | **A** | `api.test.js`, `api-workflows.test.js`, `modules.test.jsx` | **Yes** |
| Production WOs, hold/resume, MRP check, BOM deduction & FG receipt | `server/src/routes/production.js`, `models/WorkOrder.js`, `ProductionPage.jsx` | **A** | `api.test.js`, `api-workflows.test.js` (incl. `INSUFFICIENT_MATERIALS`), `modules.test.jsx`, live HTTP smoke | **Yes** |
| Quality lot inspections (`<95%` flag) & CAPA lifecycle | `server/src/routes/quality.js`, `models/Inspection.js`, `models/Capa.js`, `QualityPage.jsx` | **A** | `api.test.js`, `api-workflows.test.js`, `modules.test.jsx` | **Yes** |
| Sales & CRM (customers create/edit, leads, SO status, internal invoice) | `server/src/routes/sales.js`, `models/Customer.js`, `Lead.js`, `SalesOrder.js`, `Invoice.js`, `SalesCrmPage.jsx` | **A** | `api.test.js`, `api-workflows.test.js`, `app.test.jsx`, `modules.test.jsx` | **Yes** |
| Dispatch scheduling & status progression (`SIM-EWB-*` simulated) | `server/src/routes/dispatch.js`, `models/Dispatch.js`, `DispatchPage.jsx` | **A / C** | `api-workflows.test.js`, `security-edges.test.js`, `modules.test.jsx` | **Yes (tracking only)** |
| Finance internal receivables, payables, expenses, two-way balance sync | `server/src/routes/finance.js`, `models/Invoice.js`, `Expense.js`, `FinancePage.jsx` | **A** | `api.test.js`, `api-workflows.test.js` (incl. reversal), `security-edges.test.js`, live HTTP smoke | **Yes (internal only)** |
| HR employees, manual attendance, leave submission/approval | `server/src/routes/hr.js`, `models/Employee.js`, `LeaveRequest.js`, `HrPage.jsx` | **A** | `api-workflows.test.js` (incl. attendance), `modules.test.jsx`, live HTTP smoke | **Yes (manual only)** |
| Reports valuation chart & CSV/JSON downloads | `server/src/routes/reports.js`, `ReportsPage.jsx`, `lib/format.js` | **A** | `api.test.js`, `modules.test.jsx` | **Yes** |
| Settings org/plant config (MongoDB persisted) & disclosures | `server/src/routes/settings.js`, `models/SystemConfig.js`, `SettingsPage.jsx` | **A** | `api.test.js`, `modules.test.jsx`, live HTTP smoke | **Yes** |
| Banking API, Statutory Payroll, Biometric, PLC/IoT, GSTN/e-Way Portal | None (explicitly disclosed stubs/omissions) | **C / D** | Verified `connected: false` / `not-implemented` / `simulated` in `/api/health` & `/api/finance/summary` | **No** |

---

## 5. Buyer Deployment Verification (Clean Extract From Final ZIP)
Extracted `nexora-manufacturing-erp-codester-v1.0.zip` into a fresh temp folder (`nexora-zip-verify-final`, removed after verification):
- **Archive check:** `110` entries, `255.1 KB`, `0` leaks (`node_modules`, `.git`, `dist`, `coverage`, `.env`, logs, `.mdmp`, `ARIBASE_*`, `PHASE_10*`, `DEMO_IP_REVIEW`).
- **Env copy:** `server/.env.example → server/.env`, `client/.env.example → client/.env` → `check:env` returned `[env-check] OK (nodeEnv=development, port=5050, demoLogin=true)`.
- **Install:** `npm --prefix server ci` (`302` packages in `8s`), `npm --prefix client ci` (`445` packages in `24s`).
- **Build:** `npm run build` (`vite v8.4.4`, `3.38s`, generated `client/dist/index.html` + `client/dist/_redirects` + assets).
- **Live HTTP backend smoke test** (`node server/src/server.js` on port `5059` with `USE_EPHEMERAL_DB=true`):
  - `GET /api/health` → `status=ok service=nexora-manufacturing-erp banking=not-implemented payroll=estimate-only plc=simulated`
  - `POST /api/auth/demo-login` (`admin`) → signed JWT issued
  - Authenticated reads → `inventory=10`, `workOrders=5`, `invoices=4`, `bankConnected=False`, `employees=6`, `connectors=5`

---

## 6. License Verification
- **`LICENSE.txt`:** Proprietary commercial license retaining ownership/copyright with `Monikarajput17`, granting buyer installation/use/modification/backup rights under Codester Regular/Extended License terms, prohibiting unauthorized redistribution/public upload/resale/sublicensing, and expressly **not** overriding third-party open-source licenses.
- **`DEPENDENCY_LICENSES.md`:** Regenerated via `node scripts/generate-license-inventory.mjs` with `0` restricted (`GPL`/`AGPL`/`UNLICENSED`) packages flagged.
- **Note:** Confirm the copyright holder name (`Monikarajput17`) matches your legal/Codester author identity before uploading.

---

## 7. Screenshot Replacement Requirements
No UI screenshots are stored inside the repository/ZIP (only Vitest `coverage/` icons, which are excluded). Before resubmitting on Codester, capture **fresh screenshots directly from the updated running app** and replace all previous Codester gallery images:
1. **Login Page** — showing **Safe Demo Login** + clear distinction between Backend API mode and Offline Preview mode.
2. **Executive Dashboard** — showing KPIs alongside visible `Simulated Trend Series` and `Simulated Shop-Floor Telemetry` badges.
3. **Inventory Management** — showing warehouse filter, Edit SKU / Adjust buttons, and Stock Movement Ledger modal.
4. **Procurement & GRN** — showing PO status dropdown (`draft`→`cancelled`), `Post GRN`, and Edit Supplier.
5. **Production Planning + MRP Modal** — showing the BOM Material Requirements shortage check modal on a Work Order.
6. **Sales & CRM** — showing SO status dropdown, Edit Customer, and `Generate Invoice`.
7. **Finance & Accounting** — showing the amber **Manual Internal Ledger Only** banner, invoice status selector, and `Simulated GST Calculation` badge.
8. **Human Resources** — showing the **Estimated Monthly CTC Summary** (`Simulated Payroll Run` — flat 12% estimate note) and manual **Today** attendance dropdown.
9. **Settings — External Connectors & RBAC** — showing the `Simulated` and `Not Implemented` connector cards (`Bank & Payment APIs`, `Payroll & Biometric Sync`).

*(Do NOT use old screenshots that imply live banking, real payroll processing, or real PLC hardware monitoring.)*

---

## 8. Actual Test & Audit Results (2026-12-23)

| Check | Result | Metrics |
| --- | --- | --- |
| `node scripts/generate-license-inventory.mjs` | **PASS** | `0` restricted licenses flagged |
| `npm --prefix server run check:env` | **PASS** | `[env-check] OK (nodeEnv=development, port=5050, demoLogin=true)` |
| `npm --prefix server run lint` | **PASS** | `0` errors, `0` warnings |
| `npm --prefix server run test:coverage` | **PASS** | **4/4 suites, 30/30 tests** (`95.33%` Stmts / `82%` Branches / `98.7%` Funcs / `97.39%` Lines) |
| `npm --prefix server audit --audit-level=moderate` | **PASS** | **`0 vulnerabilities`** |
| `npm --prefix client run lint` | **PASS** | `0` errors, `0` warnings |
| `npm --prefix client run test:coverage` | **PASS** | **2/2 suites, 11/11 tests** (`68.64%` Stmts / `65.62%` Branches / `61.74%` Funcs / `71.56%` Lines) |
| `npm --prefix client run build` | **PASS** | `705ms` (`index.html` `0.57 kB`, CSS `18.16 kB`, JS `744.06 kB` / `202.51 kB` gzip) |
| `npm --prefix client audit --audit-level=moderate` | **PASS** | **`0 vulnerabilities`** |
| Clean ZIP Extract Install + Build + Live HTTP Smoke | **PASS** | `server` `302` pkgs, `client` `445` pkgs, build `3.38s`, live API smoke verified |

---

## 9. Final Listing Readiness
- **Source Code & Deployable Workflows:** **READY** (all advertised workflows implemented, tested, and verified live from the extracted ZIP).
- **Security & Audits:** **READY** (`0` vulnerabilities in both `server` and `client`).
- **Licensing & Third-Party Notices:** **READY** (`LICENSE.txt` + regenerated `DEPENDENCY_LICENSES.md`).
- **Listing Copy & Internal Docs:** **READY** (all stale claims removed across `CODESTER_LISTING.md`, `README.md`, `docs/ARCHITECTURE.md`, `BUYER_DEMO_PACK/*`, and `package.json` descriptions).
- **Manual Pre-Submission Steps Remaining:**
  1. Capture and upload the 9 updated Codester screenshots listed in Section 7.
  2. Replace the rejected Codester listing text with `CODESTER_LISTING.md`.
  3. Confirm copyright holder identity in `LICENSE.txt` matches your Codester account.
  4. *(Optional)* Host `server/` with persistent MongoDB if reviewers expect a live database-backed demo URL instead of static Netlify Offline Preview.

---

## 10. Exact Final ZIP Path
`C:\Users\admin\.gemini\antigravity\scratch\nexora-manufacturing-erp-codester-v1.0.zip`

*(Stopped here per instructions — not submitted to Codester, not pushed to GitHub, and live Netlify deployment untouched.)*
