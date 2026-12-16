# PHASE 10C — FINAL SECURITY, COVERAGE & CI/CD HARDENING REPORT

**Project:** `F:\nexora-manufacturing-demo`  
**Product:** NEXORA MANUFACTURING ERP DEMO (*Nexora Industrial Works*, Pune, India)  
**Scope:** Credential security verification, expanded server test coverage & coverage threshold hardening, CI/CD hardening (`.github/workflows/ci.yml`), full post-edit regression execution, and honest disclosure of remaining technical limitations. `F:\ss eng` was not modified.

---

## 1. Credential Security Findings & Hardening (Stage 1)

Inspected `server/src/seed/seedData.js`, `server/src/seed/seed*.js`, `server/src/routes/auth.js`, `server/src/config/env.js`, `server/src/models/User.js`, `server/src/middleware/auth.js`, `docs/ARCHITECTURE.md`, and `BUYER_DEMO_PACK/BUYER_DEMO_GUIDE.md`:

| Control | Verification Finding | Evidence |
| --- | --- | --- |
| **No Plaintext Committed Passwords** | Passed — Repository scan across source and buyer docs found zero hardcoded demo passphrases or reusable credentials. | `server/src/seed/seedData.js:43,68-69` |
| **bcrypt Hashing (`bcryptjs`)** | Passed — `UserSchema.methods.setPassword` hashes with `bcrypt.genSalt(10)`; `passwordHash` uses `select: false` and is stripped from `toJSON()`. Default ephemeral seed runs produce `$2a$10$` / `$2b$10$` hashes. | `server/src/models/User.js:26,35-51` |
| **No Static JWT Dev Fallback** | Passed — `parseEnv()` generates an ephemeral 48-byte CSPRNG secret (`crypto.randomBytes(48).toString('hex')`) when `JWT_SECRET` is omitted in dev/test, rejects `< 16`-char secrets in dev, and fails fast in `production` for missing, `< 32`-char, default, or `dev-only-` secrets. | `server/src/config/env.js:54-69` |
| **Production Demo Login Disabled** | Passed — `enableDemoLogin` is forced to `false` whenever `NODE_ENV === 'production'`, and both `POST /api/auth/demo-login` and `GET /api/auth/demo-personas` return `403 DEMO_DISABLED` when `cfg.isProd \|\| !cfg.enableDemoLogin`. | `server/src/config/env.js:80`, `server/src/routes/auth.js:48-50,70-72` |
| **Dev Safe Demo Login Preserved** | Passed — Development/test evaluation retains role-based Safe Demo Login (`POST /api/auth/demo-login`) without committing reusable passwords. | `server/src/routes/auth.js:66-84`, `client/src/pages/LoginPage.jsx` |
| **Stale Docs Remediated** | Fixed — Updated two documentation paragraphs that still referred to passwords inside `seedData.js` to reflect `DEMO_SEED_PASSWORD` / ephemeral random CSPRNG hashing and `/api/auth/register`. | `docs/ARCHITECTURE.md:33`, `BUYER_DEMO_PACK/BUYER_DEMO_GUIDE.md:11-12` |
| **Security Regression Tests Added** | Passed — Added tests verifying ephemeral default bcrypt hashing, rejection of static guessed passwords, deactivated user blocking (`401`/`404`), expired/non-Bearer JWT rejection, short dev `JWT_SECRET` rejection, and `ENABLE_DEMO_LOGIN=false`. | `server/tests/env.test.js`, `server/tests/security-edges.test.js` |

---

## 2. Server & Client Test Coverage (Stage 2)

### Server Coverage (`@vitest/coverage-v8`, Thresholds Raised to `90 / 80 / 90 / 90`)

| Metric | Stage 2 Baseline (23 Tests / 3 Files) | Final After Phase 10C (29 Tests / 4 Files) | Configured Minimum Threshold |
| --- | ---: | ---: | ---: |
| **Statements** | `93.97%` | **`95.99%`** | `90%` |
| **Branches** | `74.22%` | **`85.77%`** | `80%` |
| **Functions** | `98.50%` | **`98.50%`** | `90%` |
| **Lines** | `96.78%` | **`97.80%`** | `90%` |

Key module coverage highlights after adding [security-edges.test.js](file:///F:/nexora-manufacturing-demo/server/tests/security-edges.test.js) and updating [env.test.js](file:///F:/nexora-manufacturing-demo/server/tests/env.test.js):
- `src/routes/auth.js`: `100%` Stmts / `100%` Branches / `100%` Funcs / `100%` Lines
- `src/config/env.js`: `100%` Stmts / `95.45%` Branches / `100%` Funcs / `100%` Lines
- `src/middleware/auth.js`: `95%` Stmts / `91.66%` Branches / `100%` Funcs / `95%` Lines
- `src/routes/bom.js`: `97.72%` Stmts / `83.33%` Branches / `100%` Funcs / `100%` Lines
- `src/routes/dispatch.js`: `96.15%` Stmts / `92.85%` Branches / `100%` Funcs / `100%` Lines
- `src/routes/finance.js`: `100%` Stmts / `90%` Branches / `100%` Funcs / `100%` Lines
- `src/seed/` (all 4 files) & `src/models/` (all 17 models): `100%` Stmts / `100%` Funcs / `100%` Lines

**Genuine Bug Caught & Fixed During Stage 2:**
- `server/src/routes/bom.js`: Using `bomSchema.partial()` on `PUT /api/bom/:id` caused Zod `.default('Rev 1.0')` and `.default(0)` to overwrite omitted `revision` and `laborProcessCost` fields back to defaults during partial updates. Split into `bomBaseSchema`, `createBomSchema`, and `updateBomSchema = bomBaseSchema.partial()` so omitted fields preserve existing database values cleanly.

### Client Coverage (`@vitest/coverage-v8`, 10 Tests / 2 Files)

| Metric | Observed Value | Configured Minimum Threshold |
| --- | ---: | ---: |
| **Statements** | **`68.95%`** | `62%` |
| **Branches** | **`67.26%`** | `60%` |
| **Functions** | **`61.37%`** | `55%` |
| **Lines** | **`71.18%`** | `62%` |

---

## 3. Before / After Vulnerability Counts

| Workspace | Phase 9 Audit Baseline (`37e5d10`) | Phase 10C Final (`npm audit --audit-level=moderate`) | Delta |
| --- | --- | --- | --- |
| **Server (`server/`)** | `11` total (`6` Critical, `2` High, `3` Moderate) | **`0` vulnerabilities** (`328` total deps) | **`-11`** |
| **Client (`client/`)** | `8` total (`2` Critical, `2` High, `4` Moderate) | **`0` vulnerabilities** (`471` total deps) | **`-8`** |
| **Combined** | **`19` vulnerabilities** | **`0` vulnerabilities** | **`-19`** |

---

## 4. CI/CD Hardening & Local Execution Results (Stage 3 & 4)

Updated `.github/workflows/ci.yml` to enforce all 9 reproducibility & security checks:
1. Clean lockfile install (`npm --prefix server ci`, `npm --prefix client ci`)
2. Dev + Production environment validation (`npm --prefix server run check:env` plus `parseEnv` production fail-fast & `enableDemoLogin=false` check)
3. Server ESLint (`npm --prefix server run lint`)
4. Client ESLint (`npm --prefix client run lint`)
5. Server tests with coverage gates (`npm --prefix server run test:coverage`)
6. Client tests with coverage gates (`npm --prefix client run test:coverage`)
7. Client production build (`npm --prefix client run build`)
8. Deterministic dependency license inventory check (`node scripts/generate-license-inventory.mjs` + `git diff --exit-code DEPENDENCY_LICENSES.md`)
9. Moderate-and-above vulnerability gate (`npm --prefix server audit --audit-level=moderate` and `npm --prefix client audit --audit-level=moderate`)

### Final Post-Edit Verification Run (Observed Exit Code `0` Across All Steps)

| Check | Command | Outcome |
| --- | --- | --- |
| **Env Validation** | `npm --prefix server run check:env` + prod guard check | Passed (`[env-check] OK (nodeEnv=development, port=5050, demoLogin=true)`) |
| **Server ESLint** | `npm --prefix server run lint` | Passed (`0` errors/warnings) |
| **Client ESLint** | `npm --prefix client run lint` | Passed (`0` errors/warnings) |
| **Server Tests + Coverage** | `npm --prefix server run test:coverage` | Passed (`4` files, `29 / 29` tests, `44.76s`) |
| **Client Tests + Coverage** | `npm --prefix client run test:coverage` | Passed (`2` files, `10 / 10` tests, `15.82s`) |
| **Production Build** | `npm --prefix client run build` | Passed (`vite v8.4.4`, `1965` modules, `2.27s`: `index.html` `0.55 kB`, CSS `17.82 kB`, JS `713.99 kB` / `196.50 kB` gzip) |
| **License Inventory** | `node scripts/generate-license-inventory.mjs` + `git diff --exit-code DEPENDENCY_LICENSES.md` | Passed (`0` restricted licenses, committed inventory exact match) |
| **Security Audit** | `npm --prefix server audit --audit-level=moderate` & `client` | Passed (`found 0 vulnerabilities` in both) |
| **Lockfile Consistency** | `npm --prefix server ci --dry-run` & `client` | Passed (`up to date in 2s` in both) |

---

## 5. Remaining Technical Limitations

1. **Simulated Features & Synthetic Data Only:** All company/employee/customer/vendor identities represent the fictional *Nexora Industrial Works* (Pune). GST summaries (`GSTR-3B`), e-Way Bill references (`SIM-EWB-*`), payroll deductions, and shop-floor PLC OEE telemetry remain simulated and explicitly badged as such; there are zero live government or ERP integrations.
2. **Client Bundle Chunk Size Advisory:** `vite build` produces `dist/assets/index-ByFbQLI4.js` (`713.99 kB` minified / `196.50 kB` gzipped), exceeding Vite's default `500 kB` warning threshold. Lazy-loading route components via `React.lazy` is optional future optimization.
3. **Browser Token Storage & Global Rate Limiting Scope:** Auth tokens use browser `sessionStorage` in the SPA rather than `HttpOnly` cookies, and `express-rate-limit` is applied to `/api/auth` rather than all `/api/*` endpoints.
4. **Single-Document Persistence (No Replica-Set Transactions):** Cross-collection updates (e.g., PO GRN -> `InventoryItem` + `StockMovement` + `Vendor`) run sequentially so they remain compatible with standalone `mongodb-memory-server` instances rather than requiring a MongoDB replica set.
5. **CI Runner Execution Environment:** Every command in `.github/workflows/ci.yml` was verified locally on Windows after the final edit, while cloud `ubuntu-latest` runner execution has not occurred because no GitHub remote or push is configured per project rules.
6. **Distribution License Intentionally Unset:** Both workspace packages remain `"private": true` with no root `LICENSE` file pending explicit owner selection.
