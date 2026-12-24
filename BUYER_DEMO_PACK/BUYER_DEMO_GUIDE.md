# Buyer Demo Guide & End-to-End Walkthrough

## 1. Safe Demo Login Instructions

The login page (`http://localhost:5174/login`) provides three clean evaluation paths without embedding hardcoded passwords in frontend JavaScript:

1. **Safe Demo Login (API Mode — Recommended):**
   - When the Express backend is running in `development` / `test` mode (`ENABLE_DEMO_LOGIN=true`), select any of the 8 synthetic personas in the **Safe Demo Login** dropdown and click **Demo Sign In**.
   - The client calls `POST /api/auth/demo-login`, receives a signed `HS256` JWT, and enforces real server-side RBAC on every request.
   - *Note:* `POST /api/auth/demo-login` is automatically disabled (`403 DEMO_DISABLED`) when `NODE_ENV=production`.
2. **Standard Credential Login:**
   - Sign in via `POST /api/auth/login` using a seeded synthetic `.example` email (for example `admin.demo@nexoraworks.example`) when you seeded the database with your own `DEMO_SEED_PASSWORD`, or authenticate with a synthetic user created via the admin-only `POST /api/auth/register` endpoint (`seedData.js` stores only `bcryptjs` hashes and never commits plaintext passwords).
3. **Simulated Offline Preview (No Backend Required):**
   - If the backend API is offline, click **Launch Preview**. The UI enters an explicitly badged **Simulated Offline Preview** mode using in-memory synthetic React state so all 12 screens remain interactive.

### Available Synthetic Evaluation Personas

| Role Key | Display Persona | Primary Permissions |
| --- | --- | --- |
| `admin` | Aarav Kulkarni | Full access across all 12 modules, user registration, and invoice settlement |
| `plant_manager` | Sneha Deshmukh | Production work orders, BOMs, inventory, procurement, quality, dispatch, leave decisions |
| `inventory_manager` | Rohan Gokhale | Inventory SKUs, stock adjustments, purchase orders, GRN posting, BOM, dispatch |
| `qa_lead` | Kavita Bhosale | Quality lot inspections, CAPA management, work order stage advancement |
| `finance_officer` | Siddharth Patwardhan | Finance ledger, invoice settlement, expense vouchers, SO invoice generation |
| `sales_exec` | Meera Chavan | Customer accounts, CRM leads, sales orders, SO invoice generation, dispatch creation |
| `hr_manager` | Nikhil Sawant | Employee roster additions, leave approvals/rejections, payroll view |
| `viewer` | Tanvi Kulkarni | Read-only evaluator access (`403 Forbidden` on mutating endpoints) |

---

## 2. Guided End-to-End Walkthrough (Synthetic Pune Operations)

Sign in as **Plant Director (`admin`)** and follow this 7-step operational flow:

### Step 1 — Executive Snapshot (`Executive Dashboard`)
- Review live KPIs aggregated from MongoDB (Inventory Valuation, Active Work Orders, Open Receivables, First-Pass Yield).
- Observe the **DEMO ENVIRONMENT** banner in the top bar and **Simulated** badges on the Revenue Trend chart and Pune Plant Line Telemetry.

### Step 2 — Material Replenishment (`Inventory` → `Procurement` → `Inventory`)
1. Open **Inventory** and note low-stock alerts (e.g., `RM-ALU-02 — 6061-T6 Extruded Aluminum Block`, `680 kg` vs. reorder level `900 kg`).
2. Click **Ledger** on any SKU to view its `StockMovement` audit trail, or click **Adjust** to record an `IN`/`OUT`/`ADJ` adjustment.
3. Open **Procurement**, click **Create Purchase Order**, select `Kaveri Specialty Steels` and `RM-ALU-02`, and submit.
4. Click **Post GRN** on a non-received PO (`PO-4103` or your new PO). The PO status becomes `received`, and **Inventory** stock automatically increments with a new `GRN-*` ledger entry.

### Step 3 — Engineering & Shop Floor (`Bill of Materials` → `Production Planning`)
1. Open **Bill of Materials**, select `NX-VLV-100` (`Nexora Servo Control Valve NV-100`), and review the material cost + CNC labor allocation and live **Buildable** unit capacity calculated against current stock.
2. Click **Update BOM** to revise labor cost or revision tag (`Rev 2.5`) and verify the unit cost recalculates automatically.
3. Open **Production Planning**, click **Schedule Work Order**, click **MRP** on a work order to check BOM material requirements & shortages, then click **Next Stage** on an active work order (`WO-7202`) to advance it across `Planned → Machining → Assembly → Testing → Completed` (completion deducts BOM components and adds finished goods to inventory when a BOM is linked and stock is sufficient).

### Step 4 — Metrology & Corrective Actions (`Quality Control`)
1. Click **Log Inspection**, enter `sampleChecked: 20` and `rejectedCount: 2` (90% yield).
2. Notice the inspection is automatically classified as `flagged` because yield is below 95%.
3. Click **Open CAPA** to log a corrective action and click **Close CAPA** once resolved.

### Step 5 — Order-to-Cash (`Sales & CRM` → `Dispatch` → `Finance`)
1. Open **Sales & CRM**, create a **New Sales Order** for `VayuFlow Process Systems` (e.g., 25 units of `NX-VLV-100`), then click **Generate Invoice** on the order.
2. Open **Dispatch**, review the `Simulated e-Way Bill Refs` badge, and click **Advance** on a `planned` shipment to move it to `loading` / `in-transit` with a generated `SIM-EWB-*` reference.
3. Open **Finance**, locate the newly issued invoice (including 18% GST), review the **Manual Internal Ledger Only** banner and `Simulated GST Calculation` summary, and update invoice status (or click **Mark Paid**) — reversing `paid → sent` automatically restores customer outstanding balance.

### Step 6 — People Operations (`HR`)
1. Open **HR**, update an employee's **Today** attendance dropdown (`present`/`leave`/`absent`), click **Request Leave** to submit a synthetic leave entry, and approve or reject a `pending` request.
2. Review the `Estimated Monthly CTC Summary` (`Simulated Payroll Run` — flat 12% estimate only, no statutory filing or bank disbursement).

### Step 7 — Analytics, Exports & Governance (`Reports` → `Settings`)
1. Open **Reports** and click **Inventory CSV**, **Work Orders CSV**, or **Snapshot JSON** to download live synthetic data files.
2. Open **Settings** to inspect the Pune unit setup, active security posture, simulated external connectors, and the 8-role RBAC matrix.
3. Sign out and sign back in as **`viewer`** (`Tanvi Kulkarni`) to verify read-only enforcement across the UI.
