# Architecture & Security Overview — NEXORA MANUFACTURING ERP DEMO

## 1. System Topology

```text
┌────────────────────────────────────────────────────────────────┐
│ React 18 + Vite + Tailwind + Recharts (client/)                │
│  ├─ AuthContext (JWT Bearer sessionStorage / Offline Preview)  │
│  ├─ ErpDataContext (Unified API + Simulated Offline adapter)   │
│  └─ 12 ERP Modules + Explicit Simulated Feature Badges         │
└───────────────────────────┬────────────────────────────────────┘
                            │ HTTPS / JSON (Bearer JWT)
                            ▼
┌────────────────────────────────────────────────────────────────┐
│ Node.js + Express REST API (server/)                           │
│  ├─ helmet(), cors(), express-rate-limit, morgan               │
│  ├─ env.js (Zod fail-fast validation on startup)               │
│  ├─ validate.js (Zod body/query/params coercion & stripping)   │
│  ├─ auth.js (HS256 JWT + RBAC requireRole(...) guards)         │
│  ├─ errors.js (ApiError + centralized JSON error normalization)│
│  └─ 12 Feature Routers (/api/auth ... /api/settings)           │
└───────────────────────────┬────────────────────────────────────┘
                            │ Mongoose ODM
                            ▼
┌────────────────────────────────────────────────────────────────┐
│ MongoDB (17 synthetic collections for Nexora Industrial Works) │
└────────────────────────────────────────────────────────────────┘
```

## 2. Security Controls

- **Environment Validation (`server/src/config/env.js`)**: Parses all environment variables with Zod. Fails fast in `production` if `JWT_SECRET` is missing, shorter than 32 characters, or matches placeholder/dev prefixes.
- **Password Security (`server/src/models/User.js`)**: Passwords are stored exclusively as `bcryptjs` hashes (`select: false` on `passwordHash`). Seeded demo personas receive `bcryptjs`-hashed credentials derived from `DEMO_SEED_PASSWORD` or ephemeral random values at seed time—no plaintext passwords, shared `'admin'` defaults, or client-embedded credentials exist in source.
- **Safe Demo Login (`POST /api/auth/demo-login`)**: Active only when `ENABLE_DEMO_LOGIN=true` and `NODE_ENV !== 'production'`. Production deployments return `403 DEMO_DISABLED`.
- **RBAC Enforcement (`server/src/middleware/auth.js`)**: Every business endpoint requires a valid `HS256` JWT (`requireAuth`). Mutating routes enforce `requireRole(...)` across 8 roles (`admin`, `plant_manager`, `inventory_manager`, `qa_lead`, `finance_officer`, `sales_exec`, `hr_manager`, `viewer`).
- **Input Validation (`server/src/middleware/validate.js`)**: All request bodies and query parameters are validated with Zod before reaching controllers.
- **Rate Limiting & Headers (`server/src/app.js`)**: `helmet()` sets secure HTTP headers and `express-rate-limit` throttles `/api/auth/*`.

## 3. Data Model Summary

17 Mongoose collections represent the fictional **Nexora Industrial Works** (Pune, India) plant operations:
- Identity: `User`
- Inventory & Procurement: `InventoryItem`, `StockMovement`, `Vendor`, `PurchaseOrder`
- Manufacturing & Quality: `WorkOrder`, `Bom`, `Inspection`, `Capa`
- Commercial & Logistics: `Customer`, `Lead`, `SalesOrder`, `Dispatch`
- Finance & HR: `Invoice`, `Expense`, `Employee`, `LeaveRequest`

## 4. Testing & CI Strategy

- **Server Tests (`server/tests/`)**: Runs against an isolated `mongodb-memory-server` instance via `supertest` and `vitest` (`29` tests across `4` suites with `@vitest/coverage-v8` thresholds) covering env validation, credential hashing, `DEMO_DISABLED` in production, RBAC (`401`/`403`), Zod validation (`400`), GRN inventory updates, BOM cost/capacity computation, QC yield, Sales-to-Finance settlement, Dispatch, HR, and error handling.
- **Client Tests (`client/src/__tests__/`)**: Uses `vitest` + `@testing-library/react` + `jsdom` (`10` tests across `2` suites with coverage thresholds) to verify Safe Demo Login, credential auth errors, all 12 ERP modules, CSV/JSON exports, and UI RBAC restrictions.
- **CI (`.github/workflows/ci.yml`)**: Executes lockfile `npm ci`, dev & production environment validation, server & client ESLint, server & client test coverage suites, Vite production build, deterministic `DEPENDENCY_LICENSES.md` verification, and `npm audit --audit-level=moderate`.
