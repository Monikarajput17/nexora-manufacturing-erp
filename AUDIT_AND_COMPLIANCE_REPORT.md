# Nexora Manufacturing ERP — Audit & Codester Compliance Report

**Audit Date:** 2026-12-23
**Repository:** `nexora-manufacturing-erp` (React 18 + Vite 8 + Tailwind CSS 3 + Node.js 22 + Express 4 + Mongoose 9)
**Rejection Addressed:**
> "The listing presents a complete manufacturing ERP, while the package describes a demonstration with simulated banking, payroll and shop-floor integrations. Please align the product and listing with the workflows a buyer can actually deploy."

---

## 1. Phase 1 Feature Audit (Verified Against Source Code & Tests)

Status Key:
- **A** = Fully implemented and deployable
- **B** = Partially implemented
- **C** = Simulated / demo only
- **D** = Not implemented
- **E** = Broken or non-functional

| Module / Capability | Before Fixes | After Fixes | Evidence |
| --- | :---: | :---: | --- |
| Auth (Login, JWT HS256, bcrypt, RBAC, Admin user management) | A | **A** | `server/src/routes/auth.js`, `server/src/middleware/auth.js`, `api.test.js`, `security-edges.test.js` |
| Inventory CRUD, adjustments, warehouse filter, valuation, alerts, ledger | B (missing edit API/UI; offline ADJ sign bug; empty opening movement) | **A** | `PATCH /api/inventory/:id`, `POST /:id/adjust`, `GET /:id/movements`, `InventoryPage.jsx`, `simulatedStore.js` |
| Procurement (Vendors, POs, status lifecycle, GRN → stock + ledger + spend) | B (missing vendor edit, PO status endpoint/UI, cancelled GRN guard, silent missing-item skip) | **A** | `PATCH /vendors/:id`, `PATCH /orders/:id/status`, atomic pre-check GRN in `procurement.js`, `ProcurementPage.jsx` |
| Bill of Materials (Create, update, cost roll-up, buildable qty) | A | **A** | `server/src/routes/bom.js`, `BomPage.jsx` |
| Production Work Orders → BOM Material Check & Stock Posting | B (did not check/deduct BOM materials or add finished goods) | **A** | `GET /work-orders/:id/materials`, idempotent deduction/receipt on completion in `production.js`, MRP modal in `ProductionPage.jsx` |
| Quality Control (Inspections, yield flagging, CAPA lifecycle) | A | **A** | `server/src/routes/quality.js`, `QualityPage.jsx` |
| Sales & CRM (Customers, leads, SOs, status, invoice generation) | B (missing customer edit, SO status UI, LTV update on invoice) | **A** | `PATCH /customers/:id`, SO status dropdown, `customer.ltv` update in `sales.js`, `SalesCrmPage.jsx` |
| Dispatch Shipment Tracking | A (tracking) / C (e-Way ref) | **A (tracking) / C (`SIM-EWB-*`)** | `server/src/routes/dispatch.js`, `DispatchPage.jsx` |
| Finance Internal Receivables, Payables, Expenses | B (reversing invoice `paid → sent` failed to restore balance; cancelled POs counted) | **A** | Two-way balance sync & cancelled PO exclusion in `finance.js`, `FinancePage.jsx` |
| Finance — Live Banking / Payment Gateway API | D | **D** | Explicitly disclosed in UI (`FinancePage.jsx`, `SettingsPage.jsx`), `/api/health`, `/api/finance/summary`, `CODESTER_LISTING.md` |
| Finance — GST Portal Sync / Filing (GSTR-3B) | C | **C** | Illustrative `18%` / est. credit calculation labeled Simulated |
| HR — Employee Roster, Manual Attendance, Leave Workflows | B (missing employee/attendance update endpoint & UI) | **A** | `PATCH /api/hr/employees/:id`, attendance selector in `HrPage.jsx` |
| HR — Automated Payroll Processing / Statutory Filing | C | **C** | Flat 12% CTC estimate clearly labeled `Estimated Monthly CTC Summary` |
| HR — Biometric Attendance Hardware Integration | D | **D** | Explicitly disclosed as Not Implemented |
| Shop-Floor PLC / IoT / MQTT / OPC-UA Telemetry | C | **C** | Static synthetic dashboard cards clearly badged `Simulated` |
| 6-Month Revenue vs Cost Chart | C | **C** | Static synthetic trend series clearly badged `Simulated Trend Series` |
| Reports & CSV / JSON Exports | A | **A** | `server/src/routes/reports.js`, `ReportsPage.jsx`, tested in `modules.test.jsx` |
| Settings & Organization / Plant Configuration | A | **A** | `server/src/routes/settings.js`, `SettingsPage.jsx` |
| Document Code Generation (`PO`, `WO`, `SO`, `INV`, `EXP`, `QC`, `CAPA`, `DSP`, `LD`, `LV`, `NX-E`) | E (collision-prone `Math.random()`) | **A** | `server/src/utils/codeGen.js` using `node:crypto` `randomInt` + random hex byte |
| Deployment Config (Netlify SPA + multi-origin CORS) | B (missing `netlify.toml` & `_redirects`, single CORS origin) | **A** | `netlify.toml`, `client/public/_redirects`, comma-separated `CLIENT_ORIGIN` in `server/src/app.js` |

---

## 2. Security & Deployment Audit Findings

- **Hardcoded Secrets / Credentials:** None found. `seedData.js` generates ephemeral CSPRNG passwords unless `DEMO_SEED_PASSWORD` is supplied. `env.js` fails fast in `NODE_ENV=production` if `JWT_SECRET` is missing, weak, or `< 32` characters.
- **Demo Mode Guard:** `/api/auth/demo-login` and `/api/auth/demo-personas` return `403 DEMO_DISABLED` when `NODE_ENV=production` or `ENABLE_DEMO_LOGIN=false`.
- **Rate Limiting:** Added global `/api` limiter (`600 / 15m`) alongside existing `/api/auth` limiter (`60 / 15m`).
- **CORS:** Updated to support comma-separated exact origins via `CLIENT_ORIGIN`.
- **Mongoose Deprecation Fix:** Changed `new: true` → `returnDocument: 'after'` in `server/src/routes/settings.js`.
- **Dependency Audit Results (2026-12-23):**
  - `server`: **`0 vulnerabilities`** (`npm --prefix server audit --audit-level=moderate`).
  - `client`: **`0 vulnerabilities`** (`npm --prefix client audit --audit-level=moderate`; upgraded dev-only `jsdom` `25.0.1` → `^27.4.0` resolving patched `parse5@8.1.1`).
- **Licensing:** Root `LICENSE.txt` added containing proprietary commercial software license (retaining ownership with `Monikarajput17`, honoring Codester buyer license tiers, prohibiting unauthorized redistribution/resale/sublicensing, and preserving third-party OSS licenses). `DEPENDENCY_LICENSES.md` regenerated with `0` restricted licenses flagged.
- **Note on Existing Minor Tech Debt:** Vite reports single-chunk size warning (`744.06 kB` minified / `202.51 kB` gzipped), and `recharts@2.x` / `eslint@9.x` print npm deprecation notices.

---

## 3. Executed Test & Build Evidence (2026-12-23)

| Command | Result | Key Metrics |
| --- | --- | --- |
| `node scripts/generate-license-inventory.mjs` | **PASS** | Regenerated `DEPENDENCY_LICENSES.md` (`0` flagged licenses) |
| `npm --prefix server run check:env` | **PASS** | `[env-check] OK (nodeEnv=development, port=5050, demoLogin=true)` |
| `npm --prefix server run lint` | **PASS** | 0 errors, 0 warnings |
| `npm --prefix server run test:coverage` | **PASS** | 4/4 suites, **30/30 tests passed** (`95.33%` Stmts / `82%` Branches / `98.7%` Funcs / `97.39%` Lines), 0 deprecation warnings |
| `npm --prefix server audit --audit-level=moderate` | **PASS** | `0 vulnerabilities` |
| `npm --prefix client run lint` | **PASS** | 0 errors, 0 warnings |
| `npm --prefix client run test:coverage` | **PASS** | 2/2 suites, **11/11 tests passed** (`68.64%` Stmts / `65.62%` Branches / `61.74%` Funcs / `71.56%` Lines) |
| `npm --prefix client run build` | **PASS** | Built in `1.64s` (`dist/index.html` 0.57 kB, CSS 18.16 kB, JS 744.06 kB / 202.51 kB gzip) |
| `npm --prefix client audit --audit-level=moderate` | **PASS** | `0 vulnerabilities` |

---

## 4. Remaining Manual Owner Actions Before Codester Resubmission

1. **Codester Submission Form & Screenshots:** Replace the rejected listing text with `CODESTER_LISTING.md` and upload fresh screenshots showing the updated honest badges (`Simulated` / `Not Implemented`).
2. **Live Hosted Backend (Optional for Demo Link):** Netlify hosts only the static frontend (Offline Preview mode). If reviewers expect a live database-backed demo URL, deploy `server/` to a persistent Node 22 + MongoDB host and configure `VITE_API_URL`.
3. **GitHub Push (Optional):** Local changes have not been pushed to GitHub per request.
