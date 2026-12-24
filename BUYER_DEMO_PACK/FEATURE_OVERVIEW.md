# Feature Overview — Nexora Manufacturing ERP

**Sample Evaluation Entity:** Nexora Industrial Works (Chakan Precision Unit 1 & Bhosari Fabrication Unit 2, Pune, India — synthetic dataset)  
**Scope Transparency:** Deployable Express + MongoDB workflows are distinguished below from simulated widgets and unimplemented external integrations.

---

## Module-by-Module Capabilities

| # | Module | Status | Key Verified Capabilities |
| --- | --- | --- | --- |
| 1 | **Executive Dashboard** | Deployable + Simulated Widgets | MongoDB-backed KPIs (inventory valuation, active work orders, open receivables, first-pass yield, attendance count) and reorder alerts. Revenue/cost trend chart (`Simulated Trend Series`) and line OEE/temperature cards (`Simulated Shop-Floor Telemetry`) use static synthetic data. |
| 2 | **Inventory** | Deployable | Multi-warehouse catalog (`WH-CHK-01`, `WH-BHS-01`, `WH-FG-01`, `WH-QA-01`), search/type/warehouse filters, SKU creation and **metadata editing**, validated stock adjustments (`IN`/`OUT`/`ADJ` preventing negative stock), reorder alerts, valuation roll-up, and per-SKU stock movement ledger. |
| 3 | **Procurement** | Deployable | Supplier creation and **editing**, purchase order creation, PO status management (`draft`, `pending`, `approved`, `in-transit`, `cancelled`), pre-validated Goods Receipt Note (`Post GRN`) posting (increments stock, logs ledger, updates vendor spend, blocks duplicate/cancelled GRNs), and deletion of unreceived/cancelled POs. |
| 4 | **Production Planning** | Deployable | Work order scheduling, hold/resume toggling, **BOM Material Requirements (MRP)** check with shortages, and stage advancement (`Planned → Machining → Assembly → Testing → Completed`). Completing a WO with a linked BOM validates stock, deducts component quantities (`OUT` ledger entries), and adds finished goods (`IN` ledger entry) idempotently. |
| 5 | **Bill of Materials (BOM)** | Deployable | Component-level BOM structures, labor & CNC process cost allocation, automatic unit cost roll-up, revision updates, and on-demand buildable unit capacity calculated from current inventory. |
| 6 | **Quality Control** | Deployable | Lot inspection logging with automatic first-pass yield calculation (auto-flagging lots `< 95%`), plus CAPA issue creation and status closure tracking. |
| 7 | **Sales & CRM** | Deployable | Customer creation and **editing**, CRM pipeline leads (create, advance stage, delete), sales order creation and **status updates** (`quotation`, `confirmed`, `in-production`, `dispatched`), and internal 18% GST invoice generation updating customer balance and LTV. |
| 8 | **Dispatch** | Deployable + Simulated Ref | Outbound shipment scheduling and status progression (`planned → loading → in-transit → delivered`). e-Way Bill references (`SIM-EWB-*`) are generated locally and **simulated** (no NIC/GSTN API). |
| 9 | **Finance** | Deployable (Internal Ledger) + Simulated GST | Internal receivables, open non-cancelled PO payables, operating expense vouchers (create/delete), and invoice status updates (`draft`, `sent`, `partial`, `paid`, `overdue`) with **two-way** customer balance sync. **No live bank/payment API.** GSTR-3B box is an illustrative estimate only. |
| 10 | **HR** | Deployable (Roster/Attendance/Leave) + Estimate Payroll | Employee roster management, **manual** daily attendance updates (`present`, `leave`, `absent`), and leave request submission and approval/rejection. **No biometric hardware or live payroll disbursement/filing.** Payroll box is a flat 12% CTC estimate only. |
| 11 | **Reports** | Deployable | Cross-warehouse valuation bar chart and client-side CSV (`Inventory CSV`, `Work Orders CSV`) and JSON (`Snapshot JSON`) downloads. |
| 12 | **Settings** | Deployable | Organization and plant unit editing (persisted in MongoDB), admin user directory (register, role change, activate/deactivate), 8-role RBAC matrix, and explicit integration status disclosures (`Simulated` / `Not Implemented`). |
