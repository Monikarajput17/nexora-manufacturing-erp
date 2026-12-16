# Phase 9 — Aribase Readiness Audit (`ARIBASE_READINESS_AUDIT.md`)

**Repository Audited:** `F:\nexora-manufacturing-demo`  
**Audit Date:** 2026-12-16  
**Audit Mode:** Strictly Read-Only (no existing project files modified, no commits made, no license added, no GitHub remote configured)  

> **Disclaimer:** All scores in this document are **internal engineering estimates** derived from static inspection, dependency audit tools, and test analysis on 2026-12-16. They are **NOT official Aribase scores** and do not represent a formal Aribase certification.

---

## 1. Executive Summary

**NEXORA MANUFACTURING ERP DEMO** is an independently constructed, full-stack JavaScript ERP demonstration application (`React 18 + Vite` frontend, `Node.js + Express + Mongoose` backend) built around a fictional Pune manufacturer (**Nexora Industrial Works**).

Across **89 source and documentation files** (`9,447` total lines excluding `node_modules`, `dist`, `.git`, and lockfiles), the codebase demonstrates clean architectural boundaries, strong buyer-ready documentation (`README.md`, `DEMO_IP_REVIEW.md`, `BUYER_DEMO_PACK/`), functional RBAC across 8 roles, Zod request validation, and 18 passing automated tests.

However, a rigorous pre-evaluation audit identifies four primary gaps holding back overall repository readiness (**Internal Estimated Overall Score: 71 / 100**):
1. **Dependency Vulnerabilities & Currency (`56/100`):** `npm audit` reports `11` vulnerabilities in `server` (`6` critical, `2` high, `3` moderate) and `8` in `client` (`2` critical, `2` high, `4` moderate), alongside major version lag (`mongoose` 8→9, `react` 18→19, `vite` 5→8, `vitest` 2→5, `zod` 3→4).
2. **Automated Test Breadth & Coverage Telemetry (`62/100`):** Only **24 of 53** API endpoints (`45.3%`) and **6 of 12** UI modules are directly tested in Vitest, and no coverage provider (`@vitest/coverage-v8`) is configured to enforce line/branch thresholds.
3. **Oversized Modules & Missing Static Linting (`74/100`):** Two files exceed 500 lines—`server/src/seed/seedData.js` (`1,079` lines, exceeding 1,000 lines) and `client/src/context/ErpDataContext.jsx` (`786` lines)—and no ESLint/Prettier checks exist in scripts or CI.
4. **Ownership / Distribution Licensing Hold (`65/100` Maintenance):** Packages intentionally remain `"private": true` without a chosen distribution license pending explicit owner approval, and Git history is a 3-commit single-day baseline without tags or Dependabot configuration.

---

## 2. Eight-Dimension Scorecard (Internal Estimates — NOT Official Aribase Scores)

| # | Dimension | Internal Estimate | Summary Assessment |
| --- | --- | :---: | --- |
| 1 | **Architecture & Robustness** | **78 / 100** | Clean REST/Mongoose/React layering and centralized error handling; penalized by 786-line `ErpDataContext.jsx`, random doc-number generation, and non-transactional multi-doc writes. |
| 2 | **Test Coverage** | **62 / 100** | 18 integration/UI tests pass reliably with `mongodb-memory-server`, but `29/53` endpoints (`54.7%`) and `6/12` UI pages lack automated tests; no code coverage reporter configured. |
| 3 | **Code Cleanliness** | **74 / 100** | Zero unused direct dependencies and zero unused named imports; penalized by `seedData.js` (`1,079` lines), `ErpDataContext.jsx` (`786` lines), duplicated KPI logic, and no ESLint/Prettier. |
| 4 | **Documentation & Onboarding** | **86 / 100** | Extensive `README.md`, `docs/ARCHITECTURE.md`, `DEMO_IP_REVIEW.md`, `DEPENDENCY_LICENSES.md`, and 5-document `BUYER_DEMO_PACK/`; minor gaps in Windows/root install ergonomics and dev login docs. |
| 5 | **Security Hygiene** | **76 / 100** | Strong bcrypt/HS256 JWT/RBAC/Zod/Helmet/rate-limit design and production fail-fast env check; penalized by plaintext demo passphrases in `seedData.js`, dev fallback JWT literal in `env.js`, and `npm audit` findings. |
| 6 | **Dependency Health** | **56 / 100** | 100% permissive OSS third-party licenses verified, but `11` server + `8` client `npm audit` advisories (critical/high/moderate) and major version lag exist across core/dev packages. |
| 7 | **CI/CD Maturity** | **72 / 100** | GitHub Actions CI runs `npm ci`, `check:env`, server tests, client tests, `vite build`, and license inventory; lacks ESLint, coverage gating, `npm audit` checks, and live MongoDB service tests. |
| 8 | **History & Maintenance** | **65 / 100** | Clean, honest 3-commit Git history on `main` with clean working tree and no fabricated history; young 1-day repo, no tags, no Dependabot, and no distribution license selected yet. |
| — | **Overall Average (Internal Estimate)** | **71 / 100** | **Solid independent demo architecture; requires dependency remediation, broader test coverage, modularizing 2 large files, and linting before formal external evaluation.** |

---

## 3. Evidence-Based Findings by Dimension

### 3.1 Architecture & Robustness — `78 / 100`
- **Strengths:**
  - Clean Express app separation (`server/src/app.js:24-100`) decoupled from HTTP/DB bootstrap (`server/src/server.js:1-38`) for Supertest testability.
  - Consistent 3-segment Zod validation middleware (`server/src/middleware/validate.js:8-29`) and normalized JSON error mapping (`server/src/utils/errors.js:26-80`) covering `ApiError`, `ZodError`, `CastError`, `ValidationError`, duplicate key `11000`, and JWT errors.
  - 17 domain Mongoose schemas (`server/src/models/*.js`) with model-level constraints and virtual properties (`InventoryItem.js:23-31`).
- **Weaknesses & Exact Evidence:**
  - `client/src/context/ErpDataContext.jsx:1-786` combines API data fetching, offline simulation state reducers, KPI math (`lines 153-249`), and 20+ mutation actions in one monolithic provider.
  - Document numbers use `Math.random()` (`procurement.js:89`, `production.js:32`, `quality.js:56,80`, `sales.js:81,126,170`, `dispatch.js:37`, `finance.js:107`, `hr.js:52,79`), risking rare `11000` unique-index collisions under concurrent requests.
  - Multi-document mutations—posting GRN (`procurement.js:115-139`) and generating/settling invoices (`sales.js:167-184`, `finance.js:76-82`)—execute sequential writes without MongoDB sessions/transactions.
- **Improvements Needed:** Split `ErpDataContext.jsx` into domain hooks + a separate simulation engine; introduce an atomic counter/UUID helper for document IDs; wrap multi-collection ledger updates in optional Mongoose transactions when running against replica sets.

### 3.2 Test Coverage — `62 / 100`
- **Strengths:**
  - Server suite (`server/tests/env.test.js:1-44`, `server/tests/api.test.js:1-278`) runs 14 tests against real `MongoMemoryServer` and `supertest`.
  - Client suite (`client/src/__tests__/app.test.jsx:1-102`) runs 4 tests in `jsdom` verifying login/offline preview, navigation, Ledger modal, `viewer` RBAC restriction, and SO-to-Invoice UI flow.
- **Weaknesses:**
  - **29 of 53** API endpoints (`54.7%`) and **6 of 12** UI pages have no direct automated test coverage (detailed in Section 5).
  - Neither `server/package.json` nor `client/package.json` installs `@vitest/coverage-v8`, so exact statement/branch/function coverage % is not measurable without modifying dependencies.
- **Improvements Needed:** Add `@vitest/coverage-v8`, enforce coverage thresholds (e.g., `>= 80%`) in CI, and add integration/UI tests for all remaining 29 endpoints and 6 pages.

### 3.3 Code Cleanliness — `74 / 100`
- **Strengths:**
  - Zero unused direct npm dependencies (`server/package.json` and `client/package.json`).
  - Zero unused named ES module imports across all `.js`/`.jsx` files.
  - Zero accidental references to third-party or prior companies in application code or documentation.
- **Weaknesses:**
  - `server/src/seed/seedData.js` is `1,079` lines (`>1,000` lines); `client/src/context/ErpDataContext.jsx` is `786` lines (`>500` lines).
  - Business rollup calculations (KPI totals, GST calculation, payroll summary) are duplicated between backend routes (`dashboard.js`, `finance.js`, `hr.js`) and `ErpDataContext.jsx:153-249`.
  - No ESLint, Prettier, or TypeScript/JSDoc typechecking is configured (`package.json`, `server/package.json`, `client/package.json`).
- **Improvements Needed:** Modularize `seedData.js` and `ErpDataContext.jsx`, extract shared calculation helpers, and add ESLint + Prettier checks to `package.json` and CI.

### 3.4 Documentation & Onboarding — `86 / 100`
- **Strengths:**
  - Complete root `README.md` (`1-81`), `docs/ARCHITECTURE.md` (`1-52`), `DEMO_IP_REVIEW.md` (`1-105`), `DEPENDENCY_LICENSES.md` (`1-66`), and 5-file `BUYER_DEMO_PACK/` (`README.md`, `BUYER_DEMO_GUIDE.md`, `FEATURE_OVERVIEW.md`, `ARCHITECTURE_AND_SECURITY.md`, `LIMITATIONS_AND_SIMULATIONS.md`).
  - Both `server/.env.example` and `client/.env.example` exist with safe placeholders.
- **Weaknesses:**
  - Root `package.json` lacks an `install:all` script, and `README.md:42-43` uses `cp` (Unix/PowerShell only; fails in Windows `cmd.exe`).
  - `README.md:54` instructs `npm run seed` before clarifying that `USE_EPHEMERAL_DB=true` auto-seeds inside `server.js` (and `seed.js` ignores `USE_EPHEMERAL_DB`).
  - Seeded login passphrases for testing `POST /api/auth/login` directly are only discoverable by reading `server/src/seed/seedData.js:28-84`.
- **Improvements Needed:** Add `"install:all"` to root `package.json`, clarify `USE_EPHEMERAL_DB` vs `npm run seed` in `README.md`, and document test login usage clearly for API evaluators.

### 3.5 Security Hygiene — `76 / 100`
- **Strengths:**
  - `User` model hashes passwords with `bcryptjs` (`salt=10`), marks `passwordHash` `select: false`, and strips it in `toJSON` (`server/src/models/User.js:22-49`).
  - `auth.js:18-41` pins `HS256`, `issuer`, and `audience`, and validates active user status from MongoDB on every request.
  - `env.js:53-63` fails fast in `production` if `JWT_SECRET` is `<32` chars, weak, or starts with `dev-only-`.
  - `auth.js:47,69` (`server/src/routes/auth.js`) hard-disables `/api/auth/demo-personas` and `/api/auth/demo-login` (`403 DEMO_DISABLED`) when `NODE_ENV === 'production'` or `ENABLE_DEMO_LOGIN=false`.
  - `helmet()`, `cors()`, `express.json({ limit: '1mb' })`, and `/api/auth` rate limiting (`authLimiter`, `max: 60 / 15m`) are active (`server/src/app.js:26-45,84`).
- **Weaknesses:** Detailed in Section 6 (plaintext demo passphrases in `seedData.js`, dev fallback secret literal in `env.js`, single-origin CORS string, no rate limiter on non-auth endpoints, `sessionStorage` JWT storage, and dependency CVEs).

### 3.6 Dependency Health — `56 / 100`
- **Strengths:** Verified 100% permissive OSS licenses across all direct and transitive dependencies (`DEPENDENCY_LICENSES.md`).
- **Weaknesses:** `npm audit` flags critical/high advisories in `mongoose`/`mongodb`, `zod`, `react-router-dom`/`react-router`, `vite`, `vitest`, and `mongodb-memory-server`, and multiple packages lag by 1–3 major versions (detailed in Section 7).

### 3.7 CI/CD Maturity — `72 / 100`
- **Strengths:** `.github/workflows/ci.yml:1-45` runs deterministic `npm ci`, `check:env`, server & client tests, Vite build, and license inventory verification on Node 22.
- **Weaknesses:** No lint stage, no coverage threshold check, no `npm audit` / security scan, and no real `mongod` service container job.

### 3.8 History & Maintenance — `65 / 100`
- **Strengths:** Genuine 3-commit progression (`37e5d10` → `00c1af2` → `cbc57ce`) on `main`, clean working tree, descriptive messages, zero fabricated/backdated history, zero unauthorized remotes.
- **Weaknesses:** Single-day history with 1 author, no semantic version tags, no Dependabot/Renovate, no `CONTRIBUTING.md`, and intentionally unassigned distribution license.

---

## 4. Files Above 500 and 1,000 Lines

Measured across all 89 non-lockfile source/documentation files (`9,447` total lines):

| File Path | Line Count | Threshold Exceeded | Audit Observation |
| --- | ---: | --- | --- |
| `server/src/seed/seedData.js` | **1,079** | **> 1,000 lines** | Monolithic seeding script defining `DEMO_PERSONAS` and inserting 17 collections in one ~990-line `seedDatabase()` function. |
| `client/src/context/ErpDataContext.jsx` | **786** | **> 500 lines** | Combines API loading, offline simulated state, dashboard/finance/payroll aggregation, and ~20 mutation handlers. |

*(Next largest files for context: `client/src/pages/SalesCrmPage.jsx` at `380` lines, `client/src/pages/InventoryPage.jsx` at `368` lines, `client/src/data/simulatedData.js` at `317` lines.)*

---

## 5. Test Coverage Report

### 5.1 Measurable Coverage Status
- **Direct Code Coverage %:** **Not directly measurable** in the current read-only state because `@vitest/coverage-v8` (or `@vitest/coverage-istanbul`) is not installed in `server/package.json` or `client/package.json`.
- **Observed Executed Suites (Phase 8 Final Run):**
  - `server`: `2` files, `14 / 14` tests passed (`tests/env.test.js`: 3, `tests/api.test.js`: 11).
  - `client`: `1` file, `4 / 4` tests passed (`src/__tests__/app.test.jsx`: 4).

### 5.2 Backend Endpoint Coverage Breakdown (`24 / 53` = `45.3%` Tested)
- **Tested Endpoints (`24`):**
  - Core/Auth (`4`): `GET /api/health`, `GET /api/settings/system`, `POST /api/auth/login`, `POST /api/auth/demo-login`.
  - Dashboard/Reports (`2`): `GET /api/dashboard/summary`, `GET /api/reports/overview`.
  - Inventory (`3`): `GET /api/inventory`, `POST /api/inventory`, `POST /api/inventory/:id/adjust`.
  - Procurement (`3`): `GET /api/procurement/orders`, `POST /api/procurement/orders/:id/grn`, `DELETE /api/procurement/orders/:id`.
  - BOM/Quality (`3`): `GET /api/bom`, `POST /api/bom`, `POST /api/quality/inspections`.
  - Sales/Dispatch/Finance/HR (`9`): `GET /api/sales/customers`, `GET/POST /api/sales/orders`, `POST /api/sales/orders/:id/invoice`, `GET /api/dispatch`, `GET /api/finance/summary`, `PATCH /api/finance/invoices/:id/status`, `GET /api/hr/employees`, `GET /api/hr/leaves`.
- **Untested Endpoints (`29`):**
  - Auth (`3`): `GET /api/auth/demo-personas`, `GET /api/auth/me`, `POST /api/auth/register`.
  - Inventory (`1`): `GET /api/inventory/:id/movements`.
  - Procurement (`3`): `GET /api/procurement/vendors`, `POST /api/procurement/vendors`, `POST /api/procurement/orders`.
  - Production (`4`): `GET /api/production/work-orders`, `POST /api/production/work-orders`, `POST /api/production/work-orders/:id/advance`, `PATCH /api/production/work-orders/:id/hold`.
  - BOM (`1`): `PUT /api/bom/:id`.
  - Quality (`4`): `GET /api/quality/inspections`, `GET /api/quality/capa`, `POST /api/quality/capa`, `PATCH /api/quality/capa/:id/status`.
  - Sales/CRM (`6`): `POST /api/sales/customers`, `GET/POST/PATCH/DELETE /api/sales/leads*`, `PATCH /api/sales/orders/:id/status`.
  - Dispatch (`2`): `POST /api/dispatch`, `POST /api/dispatch/:id/advance`.
  - Finance (`2`): `POST /api/finance/expenses`, `DELETE /api/finance/expenses/:id`.
  - HR (`3`): `POST /api/hr/employees`, `POST /api/hr/leaves`, `PATCH /api/hr/leaves/:id/decision`.

### 5.3 Missing Negative, Edge-Case & UI Tests
- **Missing API Edge Cases:** Production mode `DEMO_DISABLED` (`403`) test on `/api/auth/demo-login` & `/api/auth/demo-personas`; rate limiter `429` verification; expired/tampered JWT rejection; duplicate `customer`/`vendor`/`bom` `409` conflict tests; invalid `ObjectId` `CastError` (`400`) test; `HR` leave invalid date range (`toDate < fromDate`); `Quality` inspection `rejectedCount > sampleChecked` (`400`).
- **Missing Client UI Tests:** `ProcurementPage`, `ProductionPage`, `QualityPage`, `DispatchPage`, `HrPage`, `ReportsPage` (CSV/JSON export trigger), and `LoginPage` live API credential error handling are untested in `client/src/__tests__/app.test.jsx`.

---

## 6. Security Findings

| Severity | Finding | Exact Evidence | Risk & Context |
| --- | --- | --- | --- |
| **Medium** | Hardcoded plaintext demo passphrases in runtime seed source | `server/src/seed/seedData.js:28,36,44,52,60,68,76,84` | Synthetic `.example` sandbox passphrases (`Nexora!Admin2026`, etc.) are committed in source; static secret scanners frequently flag password literals outside `tests/`. |
| **Medium** | Hardcoded development fallback `JWT_SECRET` in `env.js` | `server/src/config/env.js:21-24` | Guarded in `production` by lines `53-63` (throws if `dev-only-` or `<32` chars), but non-production runs silently accept the static default literal. |
| **Medium** | Critical/high dependency vulnerabilities in runtime packages (`mongoose`, `zod`, `react-router-dom`) | `npm audit` (`server` & `client`, Section 7) | Runtime `mongoose`/`mongodb` (`SRV` / timeout / OIDC advisories), `zod`, and `react-router` advisories require version upgrades. |
| **Low** | Single-origin CORS string without multi-origin parsing | `server/src/app.js:27` | `cors({ origin: config.clientOrigin })` does not validate URL syntax or allow comma-separated preview origins cleanly. |
| **Low** | Rate limiting restricted to `/api/auth` | `server/src/app.js:34-45,84` | Business write/read routes lack global API throttling against request floods. |
| **Low** | JWT persisted in browser `sessionStorage` | `client/src/context/AuthContext.jsx:10,27-30` | Acceptable for an isolated demo SPA, though any XSS vulnerability could read `sessionStorage`; production apps should prefer `HttpOnly; Secure; SameSite` cookies. |
| **Info** | `DEMO_LOGIN` disabled in production & `passwordHash` hidden | `server/src/routes/auth.js:47,69`, `server/src/models/User.js:26,46-51` | Properly enforced: `NODE_ENV === 'production'` blocks demo endpoints (`403 DEMO_DISABLED`) and strips `passwordHash` from JSON responses. |

---

## 7. Dependency and License Findings

### 7.1 `npm audit` Results (Observed 2026-12-16)
- **Server (`server/package-lock.json` — 321 total dependencies: 49 prod, 273 dev):**
  - **11 vulnerabilities total:** `6` Critical, `2` High, `3` Moderate.
  - **Runtime (`dependencies`):** `mongoose` (`8.24.15` → transitive `mongodb`, critical/high/moderate; fix suggests `mongoose@9.13.6` major), `zod` (`3.25.76` high; fix suggests `zod@4.6.7` major).
  - **Dev/Test (`devDependencies`):** `mongodb-memory-server` (`10.4.3`, critical; fix `12.0.0`), `vitest` (`2.1.9`, critical; `tinypool` critical, `vite` high, `@vitest/mocker`/`vite-node`/`esbuild` moderate; fix `vitest@5.1.2`).
- **Client (`client/package-lock.json`):**
  - **8 vulnerabilities total:** `2` Critical, `2` High, `4` Moderate.
  - **Runtime (`dependencies`):** `react-router-dom` (`6.30.6` moderate) / `react-router` (high; fix suggests `react-router-dom@7.18.7` major).
  - **Dev/Test (`devDependencies`):** `vite` (`5.4.21`, high; `esbuild` moderate; fix `vite@8.4.4`), `vitest` (`2.1.9`, critical; `tinypool` critical, `@vitest/mocker`/`vite-node` moderate; fix `vitest@5.1.2`).

### 7.2 Outdated Packages (`npm outdated`)
- **Server:** `bcryptjs` (`2.4.3` → `3.0.3`), `dotenv` (`16.6.1` → `18.0.10`), `express` (`4.22.3` → `5.3.0`), `express-rate-limit` (`7.5.1` → `8.7.6`), `helmet` (`8.3.1` → `9.0.0`), `mongodb-memory-server` (`10.4.3` → `12.0.0`), `mongoose` (`8.24.15` → `9.13.6`), `vitest` (`2.1.9` → `5.1.2`), `zod` (`3.25.76` → `4.6.7`).
- **Client:** `@testing-library/jest-dom` (`6.9.1` → `8.0.0`), `@vitejs/plugin-react` (`4.7.0` → `6.3.1`), `jsdom` (`25.0.1` → `31.3.0`), `lucide-react` (`0.460.0` → `1.93.0`), `react` & `react-dom` (`18.3.1` → `19.3.1`), `react-router-dom` (`6.30.6` → `7.18.7`), `recharts` (`2.15.4` → `3.11.3`), `tailwindcss` (`3.4.19` → `4.3.5`), `vite` (`5.4.21` → `8.4.4`), `vitest` (`2.1.9` → `5.1.2`).

### 7.3 License Compatibility
- Inspected via `DEPENDENCY_LICENSES.md` (`scripts/generate-license-inventory.mjs`):
  - **Server transitive counts:** `MIT` (239), `Apache-2.0` (16), `ISC` (9), `BSD-3-Clause` (4), `BSD-2-Clause` (2), `0BSD` (1).
  - **Client transitive counts:** `MIT` (281), `ISC` (25), `Apache-2.0` (6), `BSD-3-Clause` (4), `BSD-2-Clause` (2), `MIT-0` (1), `CC-BY-4.0` (1), `MIT AND ISC` (1).
  - **Result:** **Zero** GPL, AGPL, or UNLICENSED third-party dependencies detected. All third-party dependencies are permissively licensed.

---

## 8. CI/CD Assessment

Evaluated `.github/workflows/ci.yml` (`lines 1-45`):
- **What Works Well:** Runs on `push`/`pull_request` to `main`, Node.js `22`, lockfile-aware npm caching, `npm ci` in both workspaces, `check:env`, `server` tests, `client` tests, `vite build`, and `generate-license-inventory.mjs`.
- **Gaps:**
  1. No ESLint / formatting stage (`eslint`, `prettier --check`).
  2. No test coverage collection or minimum coverage threshold enforcement.
  3. No `npm audit --audit-level=high` (or Dependabot) security gate.
  4. `scripts/generate-license-inventory.mjs` overwrites `DEPENDENCY_LICENSES.md` in CI without checking `git diff --exit-code` to fail if the committed inventory is stale.
  5. No MongoDB service-container job verifying `npm run seed` against a real `mongod` instance (only `MongoMemoryServer` is tested in CI).

---

## 9. Git History Assessment

- **Branch & Tags:** Single branch `main`, `0` tags, `0` remotes configured (`git remote -v` empty).
- **Working Tree:** Clean (`nothing to commit, working tree clean` prior to creating this report).
- **Commits (3 total, all genuine local timestamps on 2026-12-16, author `Monikarajput17`):**
  1. `37e5d10` — `Initial commit: Nexora Manufacturing ERP Demo (independent synthetic demo)` (86 files)
  2. `00c1af2` — `Phase 7 QA: complete SO-to-invoice workflow, CRUD actions, layout fixes, and regression tests` (17 files)
  3. `cbc57ce` — `Phase 8: Buyer-ready demo polish, DEMO ENVIRONMENT labels, and BUYER_DEMO_PACK` (17 files)
- **Assessment:** Clean, non-fabricated progression matching Phase 1–8 work. For formal maturity, a repository benefits from multi-sprint history, release tags, and contributor/maintenance metadata (`CONTRIBUTING.md`, Dependabot).

---

## 10. Fresh Clone Reproducibility

- **Verified:**
  - `server/.env.example` and `client/.env.example` document all required variables (`NODE_ENV`, `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES`, `CLIENT_ORIGIN`, `ENABLE_DEMO_LOGIN`, `USE_EPHEMERAL_DB`, `VITE_API_URL`, `VITE_ENABLE_SIMULATED_PREVIEW`).
  - `npm --prefix server run check:env`, `npm --prefix server test`, `npm --prefix client test`, and `npm --prefix client run build` all work from committed configuration without requiring manual DB installation (server tests use `mongodb-memory-server`).
- **Friction / Minor Gaps Found:**
  1. No root `install:all` script (`npm install` at root does not install `server/` and `client/` dependencies).
  2. `README.md:42-43` uses `cp` (fails in Windows `cmd.exe`, works in bash/PowerShell).
  3. `README.md:54` puts `npm run seed` before explaining that `USE_EPHEMERAL_DB=true` handles seeding automatically on `server.js` startup (`seed.js` itself always connects to `MONGO_URI` and fails if MongoDB isn't running).
  4. Evaluating `POST /api/auth/login` manually requires looking up seeded synthetic passwords inside `server/src/seed/seedData.js`.

---

## 11. Ownership and Licensing Risks

Reviewed `DEMO_IP_REVIEW.md`, `README.md`, root/`server`/`client` `package.json`, `DEPENDENCY_LICENSES.md`, and full codebase:
- **Clean-Room Independence:** `DEMO_IP_REVIEW.md` documents the read-only IP audit of `F:\ss eng` (which carried `UNLICENSED` / `© SS Eng`). Zero proprietary code, design assets, Rajkot references, or real OEM/supplier names from `F:\ss eng` appear in `F:\nexora-manufacturing-demo`.
- **Distribution License Status (Intentional Hold):** Root, `server/package.json`, and `client/package.json` all carry `"private": true` with **no** `license` field and **no** root `LICENSE` file (`README.md:5`). Under copyright law, repositories without a license grant are effectively "All Rights Reserved" by default until the rightful owner selects and publishes a license.
- **Authorship Caveat:** Git authorship (`Monikarajput17`) and AI-assisted code generation do **not** independently prove legal copyright ownership without clear contributor/work-for-hire status.
- **Third-Party Dependency Licenses:** Fully permissive (`MIT`, `ISC`, `Apache-2.0`, `BSD-2/3-Clause`, `0BSD`, `MIT-0`, `CC-BY-4.0`). No copyleft or unlicensed dependencies present.

---

## 12. Prioritized Improvement Roadmap

| Priority | Problem | Evidence | Recommended Fix | Expected Quality Improvement |
| --- | --- | --- | --- | --- |
| **Critical** | Unresolved critical/high `npm audit` advisories in core runtime & test packages (`mongoose`, `zod`, `react-router-dom`, `vite`, `vitest`, `mongodb-memory-server`) | `npm audit` in `server` (11 vulns: 6 critical, 2 high) & `client` (8 vulns: 2 critical, 2 high) | Upgrade `mongoose` (`^9.x`), `zod` (`^4.x`), `react-router-dom` (`^7.x`), `vite` (`^8.x`), `vitest` (`^5.x`), `mongodb-memory-server` (`^12.x`) with regression testing | Eliminates known CVEs and lifts **Dependency Health** from ~56 to ~90+ |
| **High** | 29 of 53 API endpoints and 6 of 12 UI pages lack automated tests; no coverage metric enforced | `server/tests/api.test.js` (`24/53` endpoints), `client/src/__tests__/app.test.jsx` (`6/12` pages), no `@vitest/coverage-v8` | Install `@vitest/coverage-v8`, add tests for Production, Quality CAPA, Dispatch, HR leaves, Vendors/Expenses, and `DEMO_DISABLED` (`403`) in production; enforce `>= 80%` threshold in CI | Lifts **Test Coverage** from ~62 to ~85+ and prevents regressions |
| **High** | Plaintext demo passphrases in `seedData.js` and dev fallback `JWT_SECRET` string in `env.js` | `server/src/seed/seedData.js:28-84`, `server/src/config/env.js:24` | Read demo seed passphrase from `DEMO_SEED_PASSWORD` env var (or generate ephemeral dev password at seed time) and require `.env` / dynamic secret in dev instead of a static literal in `env.js` | Removes static secret-scanner flags and lifts **Security Hygiene** from ~76 to ~86+ |
| **High** | No ESLint, Prettier, or CI security/staleness gates | `package.json`, `.github/workflows/ci.yml:1-45` | Add ESLint + Prettier scripts, add `lint`, `coverage`, `npm audit --audit-level=high`, `git diff --exit-code DEPENDENCY_LICENSES.md`, and a `mongo:7` service job in CI | Lifts **CI/CD Maturity** (~72 → ~88) and **Code Cleanliness** (~74 → ~84) |
| **Medium** | Two oversized files (`seedData.js` 1,079 lines; `ErpDataContext.jsx` 786 lines) & duplicated rollup math | `server/src/seed/seedData.js`, `client/src/context/ErpDataContext.jsx:153-249` | Split `seedData.js` into 5 domain seeders and split `ErpDataContext.jsx` into domain hooks + separate `simulatedStore.js` reducer; extract shared code generator (`generateDocCode`) | Eliminates >500-line files and lifts **Architecture** (~78 → ~86) & **Cleanliness** |
| **Medium** | Non-atomic `Math.random()` document IDs and sequential multi-doc writes | `procurement.js:89,115-139`, `sales.js:170-182`, `finance.js:76-82` | Replace `Math.random()` with atomic sequence/UUID generator; wrap multi-doc ledger updates in Mongoose transactions when supported | Prevents `11000` ID collisions and partial ledger state |
| **Medium** | Rate limiting missing on non-auth routes; single-origin CORS string | `server/src/app.js:27,84` | Add general API rate limiter (`express-rate-limit`), support comma-separated `CLIENT_ORIGIN` list with URL validation, and optionally evaluate `HttpOnly` cookie auth for production | Strengthens DoS & cross-origin hardening |
| **Low** | Minor fresh-clone ergonomics & missing maintenance metadata | `package.json`, `README.md:42-55`, repo root | Add `"install:all"` script, clarify Windows/ephemeral DB setup in `README.md`, add `CONTRIBUTING.md` / Dependabot, and choose a distribution `LICENSE` once owner approves | Improves **Onboarding** (~86 → ~92) & **Maintenance** (~65 → ~78) |
