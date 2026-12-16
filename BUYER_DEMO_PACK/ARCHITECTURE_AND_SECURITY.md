# Technical Architecture & Security Overview

## 1. Technology Stack

- **Frontend:** React 18, Vite 5, React Router 6, Tailwind CSS 3, Recharts 2, Lucide Icons (`client/`).
- **Backend:** Node.js (ESM), Express 4, Mongoose 8, Zod 3, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `morgan` (`server/`).
- **Database:** MongoDB (17 Mongoose schemas) with optional `mongodb-memory-server` ephemeral mode (`USE_EPHEMERAL_DB=true`) for isolated local evaluation and automated integration tests.
- **Verification & CI:** Vitest, Supertest, Testing Library (`jsdom`), GitHub Actions CI (`.github/workflows/ci.yml`), and automated dependency license inventory (`scripts/generate-license-inventory.mjs`).

## 2. System Architecture

1. **Client Layer (`client/src/`):**
   - `AuthContext` holds session metadata in `sessionStorage` and provides role-check helpers (`can(...roles)`).
   - `ErpDataContext` routes reads and mutations either to the live Express REST API (`mode === 'api'`) or to an isolated in-memory simulated preview store (`mode === 'simulated'`).
2. **API & Middleware Layer (`server/src/`):**
   - `env.js`: Validates environment variables via Zod on startup and fails fast in `production` if `JWT_SECRET` is weak, short (`< 32` chars), or uses development/placeholder strings.
   - `app.js`: Applies `helmet()` security headers, strict `CLIENT_ORIGIN` CORS, `1mb` JSON payload limit, and `/api/auth` rate limiting (`express-rate-limit`).
   - `validate.js`: Validates request `params`, `query`, and `body` with Zod schemas, stripping unexpected fields and returning structured `400 VALIDATION_ERROR` responses.
   - `auth.js`: Verifies `HS256` JWTs (`issuer` & `audience` pinned), confirms the user is active in MongoDB, and enforces role gates via `requireRole(...allowedRoles)`.
   - `errors.js`: Centralized JSON error normalization (`ApiError`, `ZodError`, Mongoose `CastError`/`ValidationError`, duplicate key `11000`, JWT errors, malformed JSON) without exposing stack traces in `production`.

## 3. Authentication & RBAC Summary

- **Password Storage:** `User` documents store only `bcryptjs` hashes (`passwordHash` has `select: false` and is stripped in `toJSON`).
- **Safe Demo Login:** `POST /api/auth/demo-login` is active only when `ENABLE_DEMO_LOGIN=true` and `NODE_ENV !== 'production'`. No demo passwords are embedded in client JavaScript bundles.
- **8 Enforced Roles:** `admin`, `plant_manager`, `inventory_manager`, `qa_lead`, `finance_officer`, `sales_exec`, `hr_manager`, `viewer`. Unauthorized role calls return `403 FORBIDDEN`.

## 4. Automated Verification & Dependency Hygiene

- **Server Tests (`server/tests/`):** 14 automated tests (`env.test.js` + `api.test.js`) covering environment validation, bcrypt auth, RBAC (`401`/`403`), Zod validation (`400`), duplicate SKU (`409`), insufficient stock (`400`), PO -> GRN stock increment, BOM cost/capacity, QC yield flagging, SO -> Invoice -> Payment settlement, and PO delete protection.
- **Client Tests (`client/src/__tests__/`):** 4 automated tests verifying Safe Demo Login, module navigation, UI RBAC hiding for `viewer`, and SO -> Invoice -> Finance flow.
- **Dependency Licenses:** All installed `server` and `client` dependencies use permissive open-source licenses (`MIT`, `ISC`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `0BSD`, `MIT-0`, `CC-BY-4.0`). No distribution license has been applied to the project root pending owner selection.
