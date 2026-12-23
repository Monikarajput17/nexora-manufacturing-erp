# Architecture & Security Overview — Nexora Manufacturing ERP

## 1. System Topology

```text
┌────────────────────────────────────────────────────────────────┐
│ React 18 + Vite 8 + Tailwind 3 + Recharts 2 (client/)          │
│  ├─ AuthContext (JWT Bearer sessionStorage / Offline Preview)  │
│  ├─ ErpDataContext (Unified API + Simulated Offline adapter)   │
│  └─ 12 ERP Modules + Explicit Simulated / Not Impl. Badges     │
└───────────────────────────┬────────────────────────────────────┘
                            │ HTTPS / JSON (Bearer JWT)
                            ▼
┌────────────────────────────────────────────────────────────────┐
│ Node.js 22 + Express 4 REST API (server/)                      │
│  ├─ helmet(), cors(), express-rate-limit, morgan               │
│  ├─ env.js (Zod fail-fast validation on startup)               │
│  ├─ validate.js (Zod body/query/params coercion & stripping)   │
│  ├─ auth.js (HS256 JWT + RBAC requireRole(...) guards)         │
│  ├─ errors.js (ApiError + centralized JSON error normalization)│
│  ├─ codeGen.js (crypto.randomInt collision-resistant IDs)      │
│  └─ 12 Feature Routers (/api/auth ... /api/settings)           │
└───────────────────────────┬────────────────────────────────────┘
                            │ Mongoose 9 ODM
                            ▼
┌────────────────────────────────────────────────────────────────┐
│ MongoDB (18 schemas; optional synthetic seed dataset)          │
└────────────────────────────────────────────────────────────────┘
```

## 2. Security Controls

- **Environment Validation (`server/src/config/env.js`)**: Parses all environment variables with Zod. Fails fast in `production` if `JWT_SECRET` is missing, shorter than 32 characters, or matches placeholder/dev prefixes.
- **Password Security (`server/src/models/User.js`)**: Passwords are stored exclusively as `bcryptjs` hashes (`passwordHash` has `select: false` and is stripped in `toJSON`). Seeded demo personas receive `bcryptjs`-hashed credentials derived from `DEMO_SEED_PASSWORD` or ephemeral random values at seed time—no plaintext passwords, shared defaults, or client-embedded credentials exist in source.
- **Safe Demo Login (`POST /api/auth/demo-login`)**: Active only when `ENABLE_DEMO_LOGIN=true` and `NODE_ENV !== 'production'`. Production deployments return `403 DEMO_DISABLED`.
- **RBAC Enforcement (`server/src/middleware/auth.js`)**: Every business endpoint requires a valid `HS256` JWT (`requireAuth`). Mutating routes enforce `requireRole(...)` across 8 roles (`admin`, `plant_manager`, `inventory_manager`, `qa_lead`, `finance_officer`, `sales_exec`, `hr_manager`, `viewer`).
- **Input Validation (`server/src/middleware/validate.js`)**: All request bodies and query parameters are validated with Zod before reaching controllers.
- **Rate Limiting, CORS & Headers (`server/src/app.js`)**: `helmet()` sets secure HTTP headers, `cors()` supports exact single or comma-separated `CLIENT_ORIGIN` values, and `express-rate-limit` throttles both `/api/*` (`600 / 15m`) and `/api/auth/*` (`60 / 15m`).

## 3. Data Model Summary

18 Mongoose collections model plant operations (optionally seeded with fictional **Nexora Industrial Works**, Pune data when running `npm run seed` or `USE_EPHEMERAL_DB=true`):
- Identity & Configuration: `User`, `SystemConfig`
- Inventory & Procurement: `InventoryItem`, `StockMovement`, `Vendor`, `PurchaseOrder`
- Manufacturing & Quality: `WorkOrder`, `Bom`, `Inspection`, `Capa`
- Commercial & Logistics: `Customer`, `Lead`, `SalesOrder`, `Dispatch`
- Finance & HR: `Invoice`, `Expense`, `Employee`, `LeaveRequest`

## 4. Testing & CI Strategy

- **Server Tests (`server/tests/`)**: Runs against an isolated `mongodb-memory-server` instance via `supertest` and `vitest` (`30` tests across `4` suites with `@vitest/coverage-v8` thresholds) covering env validation, credential hashing, `DEMO_DISABLED` in production, RBAC (`401`/`403`), Zod validation (`400`), inventory editing & adjustments, procurement vendor edit / PO status / GRN blocking & updates, BOM cost/capacity, production MRP checks + material deduction + finished goods receipt, QC yield, Sales-to-Finance two-way settlement, Dispatch, HR manual attendance & leave, and error handling.
- **Client Tests (`client/src/__tests__/`)**: Uses `vitest` + `@testing-library/react` + `jsdom@27.4.0` (`11` tests across `2` suites with coverage thresholds) to verify Safe Demo Login, credential auth errors, all 12 ERP modules, new Edit/MRP/Status/Attendance workflows, CSV/JSON exports, and UI RBAC restrictions.
- **CI (`.github/workflows/ci.yml`)**: Executes lockfile `npm ci`, dev & production environment validation, server & client ESLint, server & client test coverage suites, Vite production build, deterministic `DEPENDENCY_LICENSES.md` verification, and `npm audit --audit-level=moderate`.
