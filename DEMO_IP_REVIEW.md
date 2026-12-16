# Phase 1 — Read-Only IP, Ownership, and Security Audit (`DEMO_IP_REVIEW.md`)

**Target Audited:** `F:\ss eng` (Git remote `origin`: `https://github.com/Monikarajput17/ss_eng`)  
**Audit Mode:** Read-only inspection (no files modified in `F:\ss eng`)  
**Audit Date:** 2026-12-16  
**Purpose:** Determine intellectual property, licensing, third-party reference, and security risks prior to building the separate **NEXORA MANUFACTURING ERP DEMO** in `F:\nexora-manufacturing-demo`.

---

## 1. Executive Summary

The `F:\ss eng` repository contains an internal full-stack manufacturing ERP application branded for **SS Eng** (described as a tractor parts and engineering products manufacturer in Rajkot, Gujarat).

- **Ownership & Licensing Risk:** The repository is **not** permissively licensed. `server/package.json` explicitly declares `"author": "SS Eng"` and `"license": "UNLICENSED"`, `README.md` carries `© SS Eng. Internal enterprise software.`, and `client/package.json` is marked `"private": true` without an open-source license.
- **Authorship Caveat:** GitHub repository ownership (`Monikarajput17`) does **not** establish legal ownership of the code, nor does AI assistance confer automatic exclusive ownership.
- **Decision:** **Zero source code, UI assets, documentation, schemas, mock data, or seed data from `F:\ss eng` may be copied, renamed, or rebranded.** The new demo (`NEXORA MANUFACTURING ERP DEMO`) must be written independently from scratch using only newly authored code, synthetic fictional data, and verified permissively licensed third-party dependencies.

---

## 2. Git History and Contributors

Inspection of `F:\ss eng\.git` (`main` branch, no tags or stashes):

| Commit | Date | Author | Message | Scope |
| --- | --- | --- | --- | --- |
| `8d47fb9e8f9288e6105ffaae8555f646f989f760` | 2026-07-16 20:35:15 +0530 | `Monikarajput17 <devimonika17may@gmail.com>` | Initial commit — SS Eng ERP: full-stack manufacturing suite | 99 files (+12,950 lines) |
| `9ecc7a7cb1b6f7572d48647c4567f414b992c517` | 2026-07-16 20:46:38 +0530 | `Monikarajput17 <devimonika17may@gmail.com>` | Add netlify.toml — build client/ app with SPA redirect for Netlify | 1 file |
| `4de39a036a9a7365eba37745dddb0157119826ea` | 2026-07-16 21:46:42 +0530 | `Monikarajput17 <devimonika17may@gmail.com>` | Make ERP interactive — working buttons across all modules | 17 files |

**Assessment:** All code arrived in bulk commits on 2026-07-16 with `.claude/launch.json` present. No copyright assignment, contributor license agreement (CLA), or reuse authorization exists in the repository.

---

## 3. Ownership, Branding, and Third-Party Reference Findings

### 3.1 SS Eng Ownership & Proprietary Notices
- `server/package.json`: `"name": "sseng-erp-server"`, `"author": "SS Eng"`, `"license": "UNLICENSED"`.
- `client/package.json`: `"name": "sseng-erp-client"`, `"private": true`, no `license` field.
- `README.md`: `"# SS Eng ERP — Enterprise Manufacturing Suite"`, footer `"© SS Eng. Internal enterprise software."`.
- `client/public/manifest.webmanifest`: `"name": "SS Eng ERP — Manufacturing Suite"`, `"description": "Enterprise ERP for SS Eng — tractor parts & engineering manufacturing."`.
- `client/index.html`, `docker-compose.yml`, `netlify.toml`, `start-*.cmd`, `start-*.ps1`, `server/README.md`: Repeated `SS Eng` / `sseng` branding and identifiers.

### 3.2 Real-World Company, OEM, Vendor, Domain, and Persona References
- **Domains & Emails:** `sseng.in`, `erp.sseng.in`, `api.sseng.in`, `admin@sseng.in`, `manager@sseng.in`, `store@sseng.in`, `qa@sseng.in`, `accounts@sseng.in`, `sales@sseng.in`.
- **Locations & Facilities:** Rajkot, Gujarat (`Plot 42, GIDC Estate, Rajkot`, `Rajkot, Gujarat — 360003`, `Rajkot Plant 1`, `Rajkot Plant 2`, `Metoda Unit`, `Shapar Warehouse`).
- **Named Persona / Contacts:** `Devendra Mehta` (`client/src/context/AuthContext.jsx`, `client/src/modules/Profile.jsx`, `client/src/components/layout/AIAssistant.jsx`), synthetic/placeholder phone `+91 98240 11223` / `+91 98240 11234`, GSTIN placeholder `24ABCDE1234F1Z5` (`Settings.jsx`).
- **Real-World OEMs, Customers & Leads (`client/src/data/mockData.js`, `server/src/seed/seed.js`, `AIAssistant.jsx`):**
  - `Mahindra & Mahindra` / `Mahindra Tractors`
  - `TAFE Tractors`
  - `Escorts Kubota`
  - `Sonalika ITL` / `Sonalika Intl`
  - `John Deere India`, `New Holland`, `Force Motors`, `VST Tillers`
- **Real-World Suppliers & Third-Party Product Names (`mockData.js`, `Settings.jsx`):**
  - `Jindal Steel & Power`, `Sundaram Fasteners`, `SKF Bearings India`, `Asian Paints Industrial`
  - `Tally ERP 9`, `WhatsApp Business`, `Zebra DS2200`

### 3.3 Environment Files, Secrets, and Insecure Demo Defaults
- **Committed `.env` files:** None found in the working tree or untracked files (only `client/.env.example` and `server/.env.example`).
- **Insecure Defaults & Auth Risks:**
  - `server/src/config/env.js` and `docker-compose.yml` fall back to `JWT_SECRET = 'change-me-in-prod'` and only emit a `console.warn` in production rather than failing fast.
  - `server/src/seed/seed.js` assigns a single shared password (`'admin'`) to all 6 seeded role accounts (`admin@sseng.in` through `sales@sseng.in`).
  - `client/src/context/AuthContext.jsx` implements a demo bypass accepting **any** email and password, storing `'demo-jwt'` in `localStorage` under `sseng-token` / `sseng-user`.
  - `client/src/modules/Login.jsx`, `README.md`, and `start-client.*` prefill/document `admin@sseng.in` / `admin`.

---

## 4. Third-Party Dependencies and Licenses

Inspected from `F:\ss eng\client\package-lock.json` and `F:\ss eng\server\package-lock.json` (lockfile package entries):

### 4.1 Direct Dependencies (`client/package.json`)
`react` (^18.3.1), `react-dom` (^18.3.1), `react-router-dom` (^6.26.0), `recharts` (^2.12.7), `lucide-react` (^0.427.0), `framer-motion` (^11.3.19), `clsx` (^2.1.1); devDependencies: `vite` (^5.3.5), `@vitejs/plugin-react` (^4.3.1), `tailwindcss` (^3.4.7), `postcss` (^8.4.40), `autoprefixer` (^10.4.19).

- **Lockfile license distribution (`client/package-lock.json`):** `MIT` (191), `ISC` (22), `Apache-2.0` (3), `BSD-3-Clause` (3), `0BSD` (1), `CC-BY-4.0` (1), `MIT AND ISC` (1), `(root)` (1).

### 4.2 Direct Dependencies (`server/package.json`)
`express` (^4.19.2), `mongoose` (^8.5.1), `jsonwebtoken` (^9.0.2), `bcryptjs` (^2.4.3), `cors` (^2.8.5), `dotenv` (^16.4.5), `morgan` (^1.10.0), `socket.io` (^4.7.5).

- **Lockfile license distribution (`server/package-lock.json`):** `MIT` (118), `Apache-2.0` (5), `ISC` (3), `BSD-3-Clause` (2), `BSD-2-Clause` (2), `UNLICENSED` (1 — the root `sseng-erp-server` package itself).

**Note:** External Google Fonts links (`Space Grotesk`, `Inter`, `JetBrains Mono`) are loaded in `client/index.html`. If fonts are used in the new project, verify their license (SIL OFL) or rely on clean system/self-hosted stacks.

---

## 5. Classification Matrix

| Area / Artifact in `F:\ss eng` | Classification | Rationale & Action for `nexora-manufacturing-demo` |
| --- | --- | --- |
| Third-party npm packages (`MIT`, `ISC`, `Apache-2.0`, `BSD-2/3-Clause`, `0BSD`, `CC-BY-4.0`) | **Reusable only if ownership or license is verified** | Standard open-source packages may be freshly installed via `npm` in the new project in compliance with their respective license notices/attribution requirements. Do not copy `package-lock.json` blindly; generate a fresh lockfile and inventory. |
| `F:\ss eng` proprietary backend (`server/src/**`, 18 Mongoose models, 10 route modules, Socket.IO `/live`, auth/error middleware) | **Requires written authorization** *(and **Must be independently recreated** for the demo)* | Marked `UNLICENSED` and `author: SS Eng`. Without documented written authorization from SS Eng / the rights holder, do not copy. Recreate all backend modules, schemas, validation, RBAC, and routes independently. |
| `F:\ss eng` proprietary frontend (`client/src/**`, layout, modules, Tailwind tokens, `index.css`) | **Requires written authorization** *(and **Must be independently recreated** for the demo)* | Marked `"private": true` with no OSI license and `© SS Eng`. Independently design and code a new React + Vite UI, layout, component library, and module workflows. |
| Visual/PWA assets (`client/public/favicon.svg`, `manifest.webmanifest`, `sw.js`, `index.html`) | **Must be independently recreated** | Contains `SS Eng` branding and custom SVG artwork. Create an original Nexora SVG mark and new HTML/manifest metadata. |
| Documentation & launch/deploy scripts (`README.md`, `server/README.md`, `docker-compose.yml`, `netlify.toml`, `start-*.ps1/.cmd`, `.claude/launch.json`) | **Must be independently recreated** | Branded for `SS Eng` and references `sseng.in`. Write fresh `README.md`, architecture docs, and CI workflow. |
| Company/OEM/vendor/employee data (`client/src/data/mockData.js`, `server/src/seed/seed.js`, `Settings.jsx`, `Profile.jsx`, `AIAssistant.jsx`) | **Must be removed because it contains sensitive information** *(and **Must be independently recreated** with fictional data)* | Contains real-world OEM/vendor names (`Mahindra`, `TAFE`, `Escorts Kubota`, `Sonalika`, `John Deere`, `Jindal Steel`, `SKF`, etc.), `SS Eng` domain/email references, Rajkot plant references, and named persona (`Devendra Mehta`). Replace entirely with 100% fictional **Nexora Industrial Works** (Pune, India) synthetic data. |
| Demo credentials & fallback JWT secret (`admin@sseng.in` / `admin`, `JWT_SECRET='change-me-in-prod'`, unauthenticated mock login bypass) | **Must be removed because it contains sensitive information** *(insecure credential/secret patterns)* | Never ship static production fallback secrets or shared `'admin'` credentials without explicit demo-mode isolation. Implement fail-fast env validation, strict input validation, bcrypt-hashed synthetic demo accounts, and clearly labeled safe demo login. |

---

## 6. Remediation Rules Applied to `F:\nexora-manufacturing-demo`

1. Leave `F:\ss eng` completely untouched.
2. Build `F:\nexora-manufacturing-demo` cleanly from scratch with original code, original design system, and `Nexora Industrial Works` (Pune, India) fictional data.
3. Explicitly label simulated features (e.g., demo auth mode, simulated floor telemetry, simulated GST/e-Way Bill status).
4. Enforce environment validation, strict RBAC, input validation, centralized error handling, automated tests, GitHub Actions CI, and a verified dependency license inventory.
5. Do not select a distribution license, connect to `ss_eng` remotes, or push to GitHub without explicit user approval.
