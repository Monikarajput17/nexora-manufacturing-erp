# Technical Architecture & Security Overview

## 1. Technology Stack

- **Frontend:** React 18, Vite 8, React Router 7, Tailwind CSS 3, Recharts 2, Lucide Icons (`client/`).
- **Backend:** Node.js 22 (ESM), Express 4, Mongoose 9, Zod 4, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `morgan` (`server/`).
- **Database:** MongoDB 7.x/8.x (18 Mongoose schemas) with optional `mongodb-memory-server` ephemeral mode (`USE_EPHEMERAL_DB=true`) for isolated local evaluation and automated integration tests.
- **Verification & CI:** Vitest 5, Supertest, Testing Library (`jsdom@27.4.0` → `parse5@8.1.1`), GitHub Actions CI (`.github/workflows/ci.yml`), and automated dependency license inventory (`scripts/generate-license-inventory.mjs`).

## 2. System Architecture

1. **Client Layer (`client/src/`):**
   - `AuthContext` holds session metadata in `sessionStorage` and provides role-check helpers (`can(...roles)`).
   - `ErpDataContext` routes reads and mutations either to the live Express REST API (`mode === 'api'`) or to an isolated in-memory simulated preview store (`mode === 'simulated'`).
2. **API & Middleware Layer (`server/src/`):**
   - `env.js`: Validates environment variables via Zod on startup and fails fast in `production` if `JWT_SECRET` is weak, short (`< 32` chars), or uses development/placeholder strings.
   - `app.js`: Applies `helmet()` security headers, single or comma-separated `CLIENT_ORIGIN` CORS, `1mb` JSON payload limit, global `/api/*` rate limiting (`600 / 15m`), and `/api/auth` rate limiting (`60 / 15m`).
   - `validate.js`: Validates request `params`, `query`, and `body` with Zod schemas, stripping unexpected fields and returning structured `400 VALIDATION_ERROR` responses.
   - `auth.js`: Verifies `HS256` JWTs (`issuer` & `audience` pinned), confirms the user is active in MongoDB, and enforces role gates via `requireRole(...allowedRoles)`.
   - `errors.js`: Centralized JSON error normalization (`ApiError`, `ZodError`, Mongoose `CastError`/`ValidationError`, duplicate key `11000`, JWT errors, malformed JSON) without exposing stack traces in `production`.

## 3. Authentication & RBAC Summary

- **Password Storage:** `User` documents store only `bcryptjs` hashes (`passwordHash` has `select: false` and is stripped in `toJSON`).
- **Safe Demo Login:** `POST /api/auth/demo-login` is active only when `ENABLE_DEMO_LOGIN=true` and `NODE_ENV !== 'production'`. No demo passwords are embedded in client JavaScript bundles.
- **8 Enforced Roles:** `admin`, `plant_manager`, `inventory_manager`, `qa_lead`, `finance_officer`, `sales_exec`, `hr_manager`, `viewer`. Unauthorized role calls return `403 FORBIDDEN`.

## 4. Automated Verification & Dependency Hygiene

- **Server Tests (`server/tests/`):** 30 automated tests across 4 suites (`env.test.js`, `api.test.js`, `api-workflows.test.js`, `security-edges.test.js`) covering environment validation, bcrypt auth, RBAC (`401`/`403`), Zod validation (`400`), duplicate SKU (`409`), insufficient stock (`400`), inventory item edit, vendor edit, PO status transitions & cancelled GRN blocking, BOM cost/capacity, WO MRP check + BOM material deduction + finished goods receipt, QC yield flagging, customer edit, SO status, two-way invoice balance reversal, manual HR attendance, and PO delete protection.
- **Client Tests (`client/src/__tests__/`):** 11 automated tests across 2 suites verifying Safe Demo Login, credential auth errors, module navigation, all 12 ERP pages, new Edit/MRP/Status/Attendance workflows, CSV/JSON exports, and UI RBAC restrictions.
- **Software & Dependency Licenses:** The application itself is governed by the proprietary commercial license in `LICENSE.txt` (retaining ownership with `Monikarajput17` and honoring Codester buyer license tiers). All third-party open-source dependencies remain under their own licenses as documented in `DEPENDENCY_LICENSES.md` (`0` GPL, AGPL, or UNLICENSED packages flagged).
