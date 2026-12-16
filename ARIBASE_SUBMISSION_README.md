# Aribase Submission Guide — NEXORA MANUFACTURING ERP DEMO

**Repository:** `nexora-manufacturing-demo`  
**Subject:** Independent Full-Stack Manufacturing ERP Demonstration Codebase (*Nexora Industrial Works* — Fictional Company, Pune, India)  
**License Status:** Unlicensed / `"private": true` (Copyright retained by submitter pending formal written agreement; all third-party packages are permissively licensed in [`DEPENDENCY_LICENSES.md`](./DEPENDENCY_LICENSES.md))

---

## 1. Purpose & Clean-Room Provenance

**NEXORA MANUFACTURING ERP DEMO** is an independently authored, JavaScript full-stack ERP application (React 18 + Vite 8 + Express 4 + Mongoose 9) covering 12 manufacturing & business modules.
- Built independently from scratch with 100% synthetic companies, employees, customers, vendors, SKUs, BOMs, and financial transactions.
- Clean-room independence and third-party dependency checks are documented in [`DEMO_IP_REVIEW.md`](./DEMO_IP_REVIEW.md) and [`DEPENDENCY_LICENSES.md`](./DEPENDENCY_LICENSES.md).
- Zero secrets, API keys, production credentials, or `.env` files are committed in Git.

---

## 2. Repository Structure

```text
nexora-manufacturing-demo/
├── .github/workflows/ci.yml   # Reproducible CI pipeline (install, env, lint, coverage, build, licenses, audit)
├── client/                    # React 18 + Vite 8 + Tailwind CSS + Recharts SPA (12 ERP screens)
│   └── src/__tests__/         # Vitest + React Testing Library UI/RBAC/module suites (10 tests)
├── server/                    # Node.js 22 + Express 4 + Mongoose 9 + Zod REST API
│   ├── src/config/            # Env validation (CSPRNG dev JWT secret; fail-fast prod check)
│   ├── src/middleware/        # HS256 JWT auth + 8-role RBAC + Zod validation
│   ├── src/models/            # 17 Mongoose schemas
│   ├── src/routes/            # 12 API route modules (/api/auth ... /api/reports)
│   ├── src/seed/              # Ephemeral/env bcrypt-hashed synthetic Pune demo seeder
│   └── tests/                 # Vitest + Supertest + MongoMemoryServer integration suites (29 tests)
├── scripts/                   # Deterministic DEPENDENCY_LICENSES.md generator
└── docs/ & BUYER_DEMO_PACK/   # Architecture, onboarding, walkthrough, and limitation disclosures
```

---

## 3. Independent Reviewer Verification Commands (Fresh Checkout)

> **Prerequisites:** Node.js `22.x` and npm. No external MongoDB installation is required to run the full test suite (`mongodb-memory-server` is used automatically by tests; local preview also supports `USE_EPHEMERAL_DB=true`).

```bash
# 1. Clean dependency installation
npm --prefix server ci
npm --prefix client ci

# 2. Validate server environment configuration
npm --prefix server run check:env

# 3. Run ESLint across server & client
npm run lint

# 4. Run server & client test suites with V8 coverage thresholds
npm --prefix server run test:coverage
npm --prefix client run test:coverage

# 5. Build client production bundle
npm --prefix client run build

# 6. Verify security audits and dependency license inventory
npm --prefix server audit --audit-level=moderate
npm --prefix client audit --audit-level=moderate
node scripts/generate-license-inventory.mjs
```

To run the interactive demo locally without installing MongoDB:
```powershell
# Terminal 1 — Ephemeral API on http://localhost:5050
$env:NODE_ENV="development"; $env:USE_EPHEMERAL_DB="true"; node server\src\server.js

# Terminal 2 — Vite SPA on http://localhost:5174
npm --prefix client run dev
```

---

## 4. Demo-Only & Simulated Integrations Disclosure

To keep evaluation self-contained and safe, no external government, tax, banking, or hardware shop-floor systems are called. The following subsystems are synthetic and explicitly badged **Simulated** in the UI:

| Feature / Subsystem | Behavior in This Repository |
| --- | --- |
| **Safe Demo Login (`POST /api/auth/demo-login`)** | Active **only** in `development`/`test` when `ENABLE_DEMO_LOGIN=true`. Always disabled (`403 DEMO_DISABLED`) when `NODE_ENV=production`. Seeded passwords use `DEMO_SEED_PASSWORD` or ephemeral random values hashed with `bcryptjs`. |
| **Offline Simulated Preview** | Client falls back (when user clicks **Launch Preview**) to in-memory React state (`client/src/data/simulatedStore.js`) if the backend API is unreachable. |
| **e-Way Bill References (`Dispatch`)** | Generates synthetic `SIM-EWB-*` references locally (`server/src/routes/dispatch.js`); no NIC/GSTN calls. |
| **GST Summary (`Finance`)** | Calculates illustrative 18% output GST and estimated input credit locally; no GSTR filing integration. |
| **Monthly Payroll (`HR`)** | Aggregates synthetic employee monthly CTC with an illustrative 12% deduction; no statutory PF/ESI/TDS or payroll disbursement. |
| **Shop-Floor PLC Telemetry (`Dashboard` & `Settings`)** | Static/synthetic OEE and temperature figures (`simulatedTelemetry`); no OPC-UA/MQTT connection. |

---

## 5. Latest Verified Test, Build & Security Results (`2026-12-16`)

| Verification Check | Observed Result |
| --- | --- |
| **Server Tests + Coverage** | `4` test files, `29 / 29` passed (`18.04s`) — `95.99%` Stmts, `85.77%` Branches, `98.5%` Funcs, `97.8%` Lines (thresholds: `90/80/90/90`) |
| **Client Tests + Coverage** | `2` test files, `10 / 10` passed (`7.13s`) — `68.66%` Stmts, `67.26%` Branches, `60.84%` Funcs, `71.08%` Lines (thresholds: `62/60/55/62`) |
| **ESLint (`server` & `client`)** | Passed (`0` errors, `0` warnings) |
| **Vite Production Build** | Passed (`vite v8.4.4`, `1965` modules, `764ms`; `index.html` `0.55 kB`, CSS `17.82 kB`, JS `713.99 kB` / `196.50 kB` gzip) |
| **Security Audits (`npm audit`)** | `0` vulnerabilities in `server` (`328` deps) and `0` vulnerabilities in `client` (`471` deps) |
| **Dependency Licenses** | Verified reproducible (`DEPENDENCY_LICENSES.md`), `0` GPL / AGPL / UNLICENSED packages |
| **Production Env & Demo Guard** | Verified fail-fast on missing/weak `JWT_SECRET` and `enableDemoLogin === false` in `NODE_ENV=production` |
