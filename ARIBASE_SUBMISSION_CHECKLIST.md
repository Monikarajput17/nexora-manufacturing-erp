# Aribase Submission Checklist (`nexora-manufacturing-demo`)

Use this checklist alongside [`ARIBASE_PHASE_11_GAP_ANALYSIS.md`](./ARIBASE_PHASE_11_GAP_ANALYSIS.md) before initiating an Aribase submission.

---

## A. Verified Automated & Codebase Readiness (Local)

- [x] **Clean-Room IP Audit Completed** — See [`DEMO_IP_REVIEW.md`](./DEMO_IP_REVIEW.md); zero code, branding, or datasets from third-party/employer repos.
- [x] **No Open-Source Distribution License Added (`private: true`)** — Copyright retained cleanly for private evaluation unless owner selects a license later.
- [x] **Third-Party Dependency Licenses Inventoried** — [`DEPENDENCY_LICENSES.md`](./DEPENDENCY_LICENSES.md) regenerated and verified (`0` restricted licenses).
- [x] **Zero Committed Secrets / Credentials** — No `.env` tracked; no plaintext seed passphrases (`seedData.js`); CSPRNG dev `JWT_SECRET` and strict prod validation (`env.js`).
- [x] **Zero `npm audit` Vulnerabilities** — Both `server/` (`328` deps) and `client/` (`471` deps) report `0` vulnerabilities.
- [x] **Lint Clean (`server` & `client`)** — `npm run lint` passes with `0` errors/warnings.
- [x] **Automated Tests & Coverage Gates Passing** — Server `29/29` (`95.99%` Stmts / `85.77%` Branches) & Client `10/10` (`68.66%` Stmts / `67.26%` Branches).
- [x] **Production Build & Auth Guards Verified** — `vite build` passes cleanly (`764ms`), and `NODE_ENV=production` enforces `enableDemoLogin=false` (`403 DEMO_DISABLED`).
- [x] **CI Workflow Verified Locally** — [`.github/workflows/ci.yml`](.github/workflows/ci.yml) covers install, env checks, ESLint, coverage, build, license check, and `npm audit --audit-level=moderate`.

---

## B. Remaining Items & Manual Owner Actions Required Before Submitting

- [ ] **Review & Approve Pending Local Edits:** Review uncommitted Phase 11 docs/changes (`git status`, `git diff`), approve, and commit locally on `main`.
- [ ] **Host on Private Git Platform (Required for Git Integration):** Push `F:\nexora-manufacturing-demo` **only** to a **private** repository on GitHub, GitLab, or Bitbucket (keep private so code is not scraped publicly). *(Alternatively, export a clean zip excluding `node_modules/`, `dist/`, `coverage/`, and any `.env` files if using direct archive submission.)*
- [ ] **Create Read-Only Access Token (If Connecting Private Repo):** Generate a fine-grained **read-only** repository token (contents/PRs/issues read-only, no write permissions) for Aribase's ephemeral sandbox scorer.
- [ ] **Complete Provenance & Legal Rights Attestation:** On `https://aribase.com`, state accurately:
  - Asset type: Full-stack Manufacturing ERP reference application (React + Express + MongoDB, 100% synthetic Pune demo data).
  - Creation history: Clean-room development created on `2026-12-16` (`c5d3db4+`, AI-assisted clean-room implementation authored/directed by `Monikarajput17`), with zero employer/client IP.
  - Known limitation: `1`-day single-branch Git history without historical PRs/issue threads (explicitly acknowledge rather than misrepresenting).
- [ ] **Await Aribase Specialist Assessment (~2 Business Days):** Aribase reviews technical quality + buyer demand fit and indicates whether the codebase qualifies for an anonymized AI-lab licensing offer.
