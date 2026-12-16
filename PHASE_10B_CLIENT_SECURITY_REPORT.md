# PHASE 10B — CLIENT DEPENDENCY SECURITY & REGRESSION REPORT

**Project:** `F:\nexora-manufacturing-demo`  
**Product:** NEXORA MANUFACTURING ERP DEMO (Fictional company: *Nexora Industrial Works*, Pune, India)  
**Scope:** Client workspace (`client/`) security audit verification, peer-dependency review, build/lint/test verification, and end-to-end live browser regression checks. Server dependencies and server source code were not modified.

---

## 1. Before / After Vulnerability Counts (`client/`)

Source baselines:
- **Before (Phase 9 Audit — `ARIBASE_READINESS_AUDIT.md`, pre-upgrade commit `37e5d10`/`cbc57ce`):** Evaluated via `npm audit` against `client/package-lock.json` prior to Phase 10 upgrades.
- **After (Phase 10B Verification — `2026-12-16`):** Verified directly via `npm --prefix client audit --json` across **471 total dependencies** (`50` prod, `422` dev, `29` optional, `8` peer).

| Severity | Before (Phase 9 Audit) | After (Phase 10B Check) | Delta |
| --- | ---: | ---: | ---: |
| **Critical** | `2` | `0` | `-2` |
| **High** | `2` | `0` | `-2` |
| **Moderate** | `4` | `0` | `-4` |
| **Low** | `0` | `0` | `0` |
| **Info** | `0` | `0` | `0` |
| **Total** | **`8`** | **`0`** | **`-8`** |

### Previously Vulnerable Dependency Paths Resolved
1. `react-router-dom` (`6.28.0` / `6.30.6`) -> `react-router` (High / Moderate advisories)
2. `vite` (`5.4.11` / `5.4.21`) -> `esbuild` (High / Moderate advisories)
3. `vitest` (`2.1.8` / `2.1.9`) -> `tinypool`, `@vitest/mocker`, `vite-node` (Critical / Moderate advisories)

---

## 2. Exact Packages Upgraded & Installed Versions

The vulnerable client packages were upgraded in Phase 10 commit `7513120` and verified in Phase 10B with `npm ls --depth=0` and `npm ci --dry-run` (`up to date in 2s`):

| Package | Type | Previous Baseline (`37e5d10`) | Current Verified Version | Purpose |
| --- | --- | --- | --- | --- |
| `react-router-dom` | Runtime | `^6.28.0` | `7.18.7` (`^7.18.7`) | Resolves router advisories cleanly; v7 future flags active in `src/App.jsx` |
| `vite` | Dev | `^5.4.11` | `8.4.4` (`^8.4.4`) | Resolves Vite / esbuild advisories |
| `@vitejs/plugin-react` | Dev | `^4.3.4` | `6.3.1` (`^6.3.1`) | Matches Vite `8.x` compatibility |
| `vitest` | Dev | `^2.1.8` | `5.1.2` (`^5.1.2`) | Resolves `vitest` / `tinypool` / `vite-node` advisories |
| `@vitest/coverage-v8` | Dev | *(Added)* | `5.1.2` (`^5.1.2`) | V8 test coverage enforcement |
| `eslint` | Dev | *(Added)* | `9.39.5` (`^9.39.5`) | JavaScript/React linting |
| `@eslint/js` | Dev | *(Added)* | `9.39.5` (`^9.39.5`) | Flat ESLint recommended ruleset |
| `eslint-plugin-react` | Dev | *(Added)* | `7.37.5` (`^7.37.5`) | React lint rules |
| `eslint-plugin-react-hooks` | Dev | *(Added)* | `7.1.1` (`^7.1.1`) | React Hooks lint rules |
| `globals` | Dev | *(Added)* | `17.15.0` (`^17.15.0`) | Browser/Node globals for ESLint |

Additional direct packages verified unchanged and vulnerability-free (`npm outdated --json` confirmed `current === wanted` for all entries):
- Runtime: `clsx@2.1.1`, `lucide-react@0.460.0`, `react@18.3.1`, `react-dom@18.3.1`, `recharts@2.15.4`
- Dev: `@testing-library/jest-dom@6.9.1`, `@testing-library/react@16.3.3`, `autoprefixer@10.7.1`, `jsdom@25.0.1`, `postcss@8.5.35`, `tailwindcss@3.4.19`

### Deferred Major Upgrades (Peer-Dependency & Scope Safety)
No additional upgrades were applied during Phase 10B because `npm audit` reported `0` vulnerabilities and all remaining outdated packages are non-vulnerable major jumps with breaking or conflicting peer requirements:
- `eslint` (`9.39.5` vs `10.17.0`) & `@eslint/js` (`9.39.5` vs `10.0.1`): `eslint-plugin-react@7.37.5` declares `peerDependencies: { "eslint": "^3 || ^4 || ^5 || ^6 || ^7 || ^8 || ^9.7" }`, so upgrading to ESLint `10.x` violates plugin peer constraints.
- `react` / `react-dom` (`18.3.1` vs `19.3.1`), `recharts` (`2.15.4` vs `3.11.3`), `tailwindcss` (`3.4.19` vs `4.3.5`), `lucide-react` (`0.460.0` vs `1.93.0`), `jsdom` (`25.0.1` vs `31.3.0`), `@testing-library/jest-dom` (`6.9.1` vs `8.0.0`): non-security major upgrades deferred to preserve React 18 + Tailwind v3 + Recharts v2 stability (`recharts@3` also introduces a `react-is` peer dependency and breaking chart API changes).

---

## 3. Automated Verification Results (`client/`)

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| **Package Tree** | `npm ls --depth=0` | Passed (`exit 0`) | All 21 direct dependencies & devDependencies resolved cleanly |
| **Security Audit** | `npm audit --json` | Passed (`0` vulns) | `0` critical, `0` high, `0` moderate, `0` low, `0` info (`471` total deps) |
| **Lockfile Consistency** | `npm ci --dry-run` | Passed (`exit 0`) | `up to date in 2s` |
| **ESLint** | `npm run lint` | Passed (`exit 0`) | `eslint .` completed with `0` errors and `0` warnings |
| **Production Build** | `npm run build` | Passed (`1.62s`) | `1965 modules transformed` -> `dist/index.html` (`0.55 kB`), `dist/assets/index-BxHjd_F4.css` (`17.82 kB`), `dist/assets/index-ByFbQLI4.js` (`713.99 kB` / `196.50 kB` gzip) |
| **Unit/Integration Tests** | `npm test` | Passed (`10/10`) | `2` files (`src/__tests__/app.test.jsx`: `4`, `src/__tests__/modules.test.jsx`: `6`) in `10.01s` |
| **Test Coverage** | `npm run test:coverage` | Passed (`10/10`) | `68.95%` Stmts (`>=62%`), `67.26%` Branches (`>=60%`), `61.37%` Funcs (`>=55%`), `71.18%` Lines (`>=62%`) |

---

## 4. Live Browser End-to-End Regression Checks

Verified against a running local instance (`http://localhost:5174` Vite client + `http://localhost:5050` Express API backed by ephemeral in-memory `MongoMemoryServer` `7.0.24` seeded with synthetic Nexora data):

| Area Tested | Observed Result |
| --- | --- |
| **Login & Demo Status (`/login`)** | Passed — Rendered `"NEXORA MANUFACTURING ERP DEMO"`, `"Nexora Industrial Works · Pune, India"`, `"DEMO ENVIRONMENT"` badge, and `"Backend API Online (development mode)"` status with `"Demo Sign In"` button. |
| **Dashboard (`/`)** | Passed — Rendered 4 KPI cards, Recharts `"Revenue vs. Manufacturing Cost (INR)"` area chart, Reorder Alerts, and Pune unit telemetry. |
| **Inventory & Ledger (`/inventory`)** | Passed — Loaded 10 SKUs, inspected `CM-BRG-7204` Stock Ledger modal, posted `+25 pcs IN` (`ADJ-PUNE`) stock adjustment, verified persistence across page reload (`1,450 -> 1,475 pcs`). |
| **Procurement & GRN (`/procurement`)** | Passed — Verified 5 Approved Suppliers and Purchase Orders; posted GRN on `PO-4104` (`pending -> received`), updating Open PO metrics and vendor YTD spend. |
| **Production & BOM (`/production`, `/bom`)** | Passed — Verified 5 Work Orders, advanced `WO-7202` (`Machining -> Assembly`), switched BOM assemblies (`NX-ACT-240` `₹4,560`, `NX-VLV-100` `₹5,797`) with live stock availability. |
| **Quality & CAPA (`/quality`)** | Passed — Verified `95.5%` Avg First-Pass Yield, Lot Inspections, and CAPA actions; closed `CAPA-301` (`in-progress -> closed`). |
| **Sales, Invoice & Finance (`/sales`, `/finance`)** | Passed — Generated invoice `INV-2026-571` (`₹12,83,250`) from `SO-8103` (`SO-8103 -> Invoiced`), settled `INV-2026-571` via `Mark Paid` (`Open Receivables: ₹47,43,250 -> ₹34,60,000`). |
| **Dispatch (`/dispatch`)** | Passed — Advanced shipment `DSP-6101` (`in-transit -> delivered`, simulated e-Way Bill `active -> closed`). |
| **HR & Leave (`/hr`)** | Passed — Verified Payroll summary, 6-employee roster, and approved leave request `LV-202` (`pending -> approved`). |
| **Reports & Exports (`/reports`)** | Passed — Verified KPIs, Recharts `"Warehouse Stock Valuation (INR)"` bar chart, and triggered `nexora-work-orders.csv`, `nexora-erp-demo-snapshot.json`, and `nexora-inventory-valuation.csv` downloads. |
| **Settings (`/settings`)** | Passed — Verified Pune unit metadata, active `Express + MongoDB REST API` (`JWT HS256 + bcryptjs`) diagnostics, simulated connector disclosures, and 8-role RBAC matrix. |
| **Role-Based Access & Logout** | Passed — Signed out cleanly to `/login`, signed in as Read-Only Auditor (`viewer`), verified read-only UI enforcement (`0` mutating buttons on Inventory, Procurement, and Finance), and signed out cleanly. |
| **Responsive Layouts** | Passed — Tested Desktop (`1440x900`), Tablet (`768x1024`, `main` `752.8px`), and Mobile (`390x844`, `main` `375.2px` with working `Toggle navigation` drawer) with `0` horizontal page overflow. |
| **Console / API Error Health** | Passed — `0` browser console errors, `0` uncaught runtime errors, and all API responses returned `200`/`201`/`304` during authenticated testing. |

---

## 5. Remaining Vulnerabilities & Compatibility Notes

- **Remaining Client Vulnerabilities:** `0` (`npm audit --json` reports `0` across all severity levels).
- **Build Chunk-Size Advisory (Non-Blocking):** `vite build` (`v8.4.4`) outputs an informational chunk-size warning for `dist/assets/index-ByFbQLI4.js` (`713.99 kB`, above Vite's default `500 kB` threshold). Optional route-level code splitting via `React.lazy` can reduce initial bundle size in a future optimization without affecting security or behavior.
- **No Unapproved Side Effects:** `server/` dependencies and code were untouched, `F:\ss eng` was untouched, no distribution license or GitHub remote was added, and no Git commits were created in this phase.
