# Known Limitations & Simulated-Features Disclosure

## 1. Non-Production Demo Status

**NEXORA MANUFACTURING ERP DEMO** is an evaluation and demonstration application built for a fictional company (**Nexora Industrial Works**, Pune, India).

- It is **not** a production-certified ERP system.
- It must **not** be used to process real customer orders, real tax filings, real payroll disbursements, or real shop-floor machine control without full production hardening, compliance certification, and domain-specific auditing.
- All company names, employee records, vendor profiles, customer accounts, SKUs, and financial figures are 100% synthetic.

## 2. Explicitly Simulated Features

Every simulated subsystem is visually badged in the user interface:

| Feature / Badge in UI | What Is Simulated |
| --- | --- |
| **Simulated Trend Series** (`Executive Dashboard`) | The 6-month revenue vs. manufacturing cost chart uses synthetic trend figures rather than historical multi-year accounting periods. |
| **Simulated Shop-Floor Telemetry** (`Executive Dashboard`) | Machine OEE percentages, active machine names, and spindle temperatures are static/synthetic demonstration telemetry (no live PLC/OPC-UA/MQTT hardware connection). |
| **Simulated e-Way Bill Refs** (`Dispatch`) | Generates synthetic reference IDs (`SIM-EWB-*`) and simulated statuses (`pending`, `generated`, `active`, `closed`) locally—does **not** call NIC/GSTN e-Way Bill APIs. |
| **Simulated GST Calculation** (`Finance`) | Computes illustrative 18% invoice GST and estimated input credit locally—does **not** implement HSN/SAC rate tables, reverse charge, or GSTR-1/2B/3B portal filing. |
| **Simulated Payroll Run** (`HR`) | Aggregates synthetic employee monthly CTC with a flat 12% illustrative deduction—does **not** compute statutory PF, ESI, PT, TDS, or bank disbursement files. |
| **All External Connectors Simulated** (`Settings`) | GST Portal Sync, e-Way Bill Gateway, and Shop-Floor PLC Telemetry cards are informational demo stubs with no external network calls. |
| **Simulated Offline Preview** (`Login` / `AppShell`) | When the Express + MongoDB backend is not running, the client can run purely in-browser using volatile React state (resets on page reload). |

## 3. Technical & Functional Scope Limitations

- **Single-Tenant Demo Dataset:** Designed around one fictional two-unit Pune organization without multi-company tenancy or multi-currency ledger revaluation.
- **Referential Delete Guardrails:** Master records (`InventoryItem`, `Bom`, `Customer`, `Vendor`, `WorkOrder`, `Employee`) omit hard-delete in favor of status transitions to preserve ledger integrity; safe deletion is available for unreceived Purchase Orders, CRM leads, and expense vouchers.
- **Session Storage for Demo Tokens:** JWT tokens are stored in `sessionStorage` for convenient SPA evaluation rather than `HttpOnly` cookies; a production deployment should evaluate `HttpOnly; Secure; SameSite` cookie-based session architecture and CSRF protection.
- **Bundle Chunk Size:** Vite bundles Recharts and all 12 module views into a single client chunk (`713.99 kB` minified / `196.50 kB` gzipped); route-level code splitting (`React.lazy`) can reduce initial download size if needed later.
- **No Distribution License Selected:** Project packages are marked `"private": true` without an OSS/commercial license until explicitly chosen by the owner.
