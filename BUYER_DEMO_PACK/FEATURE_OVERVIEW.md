# Feature Overview — NEXORA MANUFACTURING ERP DEMO

**Fictional Entity:** Nexora Industrial Works (Chakan Precision Unit 1 & Bhosari Fabrication Unit 2, Pune, India)  
**Product Focus:** Precision servo control valves, rotary pneumatic actuators, hydraulic manifolds, and flow regulators.

---

## Module-by-Module Capabilities

| # | Module | Key Capabilities Demonstrated |
| --- | --- | --- |
| 1 | **Executive Dashboard** | Live cross-module KPIs (inventory valuation, active work orders, open receivables, first-pass yield), reorder alerts, revenue/cost trend chart *(simulated series)*, and Pune line OEE telemetry *(simulated)*. |
| 2 | **Inventory** | Multi-warehouse catalog (`WH-CHK-01`, `WH-BHS-01`, `WH-FG-01`, `WH-QA-01`), search/type/warehouse filtering, SKU registration, validated stock adjustments (`IN`/`OUT`/`ADJ` preventing negative stock), and per-SKU stock movement ledger. |
| 3 | **Procurement** | Synthetic Maharashtra supplier directory, purchase order creation, atomic Goods Receipt Note (`Post GRN`) posting that increments inventory and records ledger movements, and safe deletion of unreceived POs. |
| 4 | **Production Planning** | Work order scheduling across 4 Pune lines, stage progression (`Planned → Machining → Assembly → Testing → Completed`), hold/resume toggling, and unit progress tracking. |
| 5 | **Bill of Materials (BOM)** | Component-level BOM structures, labor & CNC process cost allocation, automatic unit cost roll-up, revision updates, and real-time buildable unit capacity checked against live inventory. |
| 6 | **Quality Control** | Lot inspection logging with automatic first-pass yield calculation (auto-flagging lots `< 95%`), plus CAPA issue creation and closure tracking. |
| 7 | **Sales & CRM** | Fictional B2B customer accounts, CRM pipeline leads (create, advance stage, delete), sales order creation, and one-click 18% GST invoice generation (`SO → Invoice`). |
| 8 | **Dispatch** | Outbound shipment scheduling from Pune units, delivery lifecycle advancement (`planned → loading → in-transit → delivered`), and simulated e-Way Bill reference tracking (`SIM-EWB-*`). |
| 9 | **Finance** | Receivables and open PO payables tracking, customer invoice settlement (`Mark Paid`) updating customer balances, operating expense vouchers (create/delete), and simulated GSTR-3B tax summary. |
| 10 | **HR** | Employee roster management, leave request submission and manager/HR approval workflow, and simulated monthly payroll summary computed from synthetic employee CTC records. |
| 11 | **Reports** | Cross-warehouse valuation bar chart, summary metrics, and client-side CSV (`Inventory CSV`, `Work Orders CSV`) and JSON (`Snapshot JSON`) exports. |
| 12 | **Settings** | Organization and Pune plant unit overview, active session & security diagnostics, simulated external connector disclosures, and 8-role RBAC permission reference matrix. |
