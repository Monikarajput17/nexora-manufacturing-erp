import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { createInitialSimulatedDataset } from '../data/simulatedData';
import { useAuth } from './AuthContext';

const ErpDataContext = createContext(null);

const STAGES = ['Planned', 'Machining', 'Assembly', 'Testing', 'Completed'];
const DISPATCH_FLOW = ['planned', 'loading', 'in-transit', 'delivered'];
const EWAY_FLOW = ['pending', 'generated', 'active', 'closed'];

function computeStockStatus(qty, reorderLevel) {
  if (qty <= reorderLevel * 0.6) return 'critical';
  if (qty <= reorderLevel) return 'low';
  return 'optimal';
}

function enrichSimBoms(boms, inventory) {
  const stockMap = new Map(inventory.map((i) => [i.sku, i.qty]));
  return boms.map((b) => {
    let minBuildable = Infinity;
    const components = b.components.map((c) => {
      const availableQty = stockMap.get(c.materialSku) ?? 0;
      const buildable = c.qtyPerUnit > 0 ? Math.floor(availableQty / c.qtyPerUnit) : 0;
      if (buildable < minBuildable) minBuildable = buildable;
      return { ...c, availableQty, inStock: availableQty >= c.qtyPerUnit };
    });
    return {
      ...b,
      components,
      maxBuildableUnits: Number.isFinite(minBuildable) ? minBuildable : 0,
    };
  });
}

export function ErpDataProvider({ children }) {
  const { isAuthenticated, mode, token, user } = useAuth();
  const [simDb, setSimDb] = useState(() => createInitialSimulatedDataset());
  const [apiState, setApiState] = useState({
    loading: false,
    error: null,
    dashboard: null,
    inventory: [],
    vendors: [],
    purchaseOrders: [],
    workOrders: [],
    boms: [],
    inspections: [],
    capa: [],
    customers: [],
    leads: [],
    salesOrders: [],
    invoices: [],
    dispatches: [],
    expenses: [],
    employees: [],
    leaves: [],
    systemSettings: null,
  });

  const refreshAll = useCallback(async () => {
    if (!isAuthenticated || mode !== 'api' || !token) return;
    setApiState((s) => ({ ...s, loading: true, error: null }));
    try {
      const [
        dashboard,
        inv,
        vnd,
        po,
        wo,
        bom,
        insp,
        capa,
        cus,
        ld,
        so,
        dsp,
        fin,
        emp,
        lv,
        sys,
      ] = await Promise.all([
        apiRequest('/dashboard/summary', { token }),
        apiRequest('/inventory', { token }),
        apiRequest('/procurement/vendors', { token }),
        apiRequest('/procurement/orders', { token }),
        apiRequest('/production/work-orders', { token }),
        apiRequest('/bom', { token }),
        apiRequest('/quality/inspections', { token }),
        apiRequest('/quality/capa', { token }),
        apiRequest('/sales/customers', { token }),
        apiRequest('/sales/leads', { token }),
        apiRequest('/sales/orders', { token }),
        apiRequest('/dispatch', { token }),
        apiRequest('/finance/summary', { token }),
        apiRequest('/hr/employees', { token }),
        apiRequest('/hr/leaves', { token }),
        apiRequest('/settings/system', { token }),
      ]);

      setApiState({
        loading: false,
        error: null,
        dashboard,
        inventory: inv.items,
        vendors: vnd.vendors,
        purchaseOrders: po.orders,
        workOrders: wo.workOrders,
        boms: bom.boms,
        inspections: insp.inspections,
        capa: capa.capa,
        customers: cus.customers,
        leads: ld.leads,
        salesOrders: so.orders,
        invoices: fin.invoices,
        payables: fin.payables,
        expenses: fin.expenses,
        financeSummary: fin,
        dispatches: dsp.dispatches,
        employees: emp.employees,
        simulatedPayroll: emp.simulatedPayroll,
        leaves: lv.leaves,
        systemSettings: sys,
      });
    } catch (err) {
      setApiState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, [isAuthenticated, mode, token]);

  useEffect(() => {
    if (isAuthenticated && mode === 'api') {
      refreshAll();
    }
  }, [isAuthenticated, mode, refreshAll]);

  // Build unified read view for both modes
  const enrichedSimInventory = simDb.inventory.map((i) => ({
    ...i,
    stockStatus: computeStockStatus(i.qty, i.reorderLevel),
    totalValue: Math.round(i.qty * i.unitCost),
  }));

  const simDashboard = {
    company: { name: 'Nexora Industrial Works', location: 'Pune, India' },
    kpis: {
      inventoryValuation: enrichedSimInventory.reduce((s, i) => s + i.totalValue, 0),
      lowStockCount: enrichedSimInventory.filter((i) => i.qty <= i.reorderLevel).length,
      activeWorkOrderCount: simDb.workOrders.filter((w) => w.status === 'active' || w.status === 'queued').length,
      pendingPoCount: simDb.purchaseOrders.filter((p) => p.status !== 'received').length,
      salesOrderValue: simDb.salesOrders.reduce((s, o) => s + o.totalValue, 0),
      receivablesOutstanding: simDb.invoices.filter((i) => i.status !== 'paid').reduce((s, i) => s + i.totalAmount, 0),
      avgFirstPassYield: Number(
        (simDb.inspections.reduce((s, i) => s + i.yieldPct, 0) / Math.max(1, simDb.inspections.length)).toFixed(1),
      ),
      openCapaCount: simDb.capa.filter((c) => c.status !== 'closed').length,
      headcountPresent: simDb.employees.filter((e) => e.attendanceStatus === 'present').length,
      headcountTotal: simDb.employees.length,
    },
    lowStockAlerts: enrichedSimInventory.filter((i) => i.qty <= i.reorderLevel),
    monthlyRevenueTrend: [
      { month: 'Jul', revenue: 3250000, cost: 2380000 },
      { month: 'Aug', revenue: 3580000, cost: 2540000 },
      { month: 'Sep', revenue: 3920000, cost: 2790000 },
      { month: 'Oct', revenue: 3740000, cost: 2680000 },
      { month: 'Nov', revenue: 4210000, cost: 2940000 },
      { month: 'Dec', revenue: 4480000, cost: 3090000 },
    ],
    simulatedTelemetry: {
      simulated: true,
      label: 'Simulated Pune Shop-Floor Telemetry',
      lines: [
        { line: 'Line P1 — CNC Machining', oeePct: 88, activeMachine: '5-Axis Haas VF4', tempC: 54, status: 'running' },
        { line: 'Line P2 — Valve Assembly', oeePct: 91, activeMachine: 'Servo Torque Cell #2', tempC: 36, status: 'running' },
        { line: 'Line P3 — Actuator Calibration', oeePct: 79, activeMachine: 'Pneumatic Rig #3', tempC: 41, status: 'running' },
        { line: 'Line P4 — Pressure Testing', oeePct: 84, activeMachine: 'Hydrostatic Bench #1', tempC: 38, status: 'running' },
      ],
    },
  };

  const simFinanceSummary = {
    totals: {
      totalReceivable: simDb.invoices.filter((i) => i.status !== 'paid').reduce((s, i) => s + i.totalAmount, 0),
      totalPayable: simDb.purchaseOrders.filter((p) => p.status !== 'received').reduce((s, p) => s + p.totalValue, 0),
      totalExpenses: simDb.expenses.reduce((s, e) => s + e.amount, 0),
      overdueCount: simDb.invoices.filter((i) => i.status === 'overdue').length,
    },
    invoices: simDb.invoices,
    payables: simDb.purchaseOrders.filter((p) => p.status !== 'received').map((p) => ({
      _id: p._id,
      poNumber: p.poNumber,
      vendorName: p.vendorName,
      amount: p.totalValue,
      eta: p.eta,
      status: p.status,
    })),
    expenses: simDb.expenses,
    simulatedGst: {
      simulated: true,
      label: 'Simulated GSTR-3B Snapshot (Synthetic Demo Data)',
      outputGst: simDb.invoices.reduce((s, i) => s + i.gstAmount, 0),
      inputCreditGst: Math.round(simDb.expenses.reduce((s, e) => s + e.amount, 0) * 0.14),
      netPayable: Math.max(
        0,
        simDb.invoices.reduce((s, i) => s + i.gstAmount, 0) -
          Math.round(simDb.expenses.reduce((s, e) => s + e.amount, 0) * 0.14),
      ),
    },
  };

  const simPayrollGross = simDb.employees.reduce((s, e) => s + e.monthlyCtc, 0);

  const data =
    mode === 'api'
      ? apiState
      : {
          loading: false,
          error: null,
          dashboard: simDashboard,
          inventory: enrichedSimInventory,
          vendors: simDb.vendors,
          purchaseOrders: simDb.purchaseOrders,
          workOrders: simDb.workOrders,
          boms: enrichSimBoms(simDb.boms, enrichedSimInventory),
          inspections: simDb.inspections,
          capa: simDb.capa,
          customers: simDb.customers,
          leads: simDb.leads,
          salesOrders: simDb.salesOrders,
          invoices: simDb.invoices,
          payables: simFinanceSummary.payables,
          expenses: simDb.expenses,
          financeSummary: simFinanceSummary,
          dispatches: simDb.dispatches,
          employees: simDb.employees,
          simulatedPayroll: {
            simulated: true,
            label: 'Simulated Monthly Payroll Summary',
            headcount: simDb.employees.length,
            grossMonthlyPayroll: simPayrollGross,
            estimatedDeductions: Math.round(simPayrollGross * 0.12),
            netDisbursal: Math.round(simPayrollGross * 0.88),
          },
          leaves: simDb.leaves,
          systemSettings: {
            company: {
              name: 'Nexora Industrial Works',
              location: 'Bhosari MIDC & Chakan Industrial Area, Pune, Maharashtra 411026',
              currency: 'INR',
              plants: [
                { code: 'PUNE-CHK-01', name: 'Chakan Precision Unit 1', focus: 'CNC Machining & Servo Valves', status: 'active' },
                { code: 'PUNE-BHS-01', name: 'Bhosari Fabrication Unit 2', focus: 'Actuators & Hydraulic Manifolds', status: 'active' },
              ],
            },
            security: {
              authMethod: 'Offline Simulated Preview (No API)',
              rbacEnforced: true,
              validationEngine: 'Client form validation',
              demoLoginEnabled: true,
            },
            simulatedConnectors: [
              { id: 'conn-gst', name: 'GST Portal Sync', status: 'simulated', note: 'Synthetic tax summary only' },
              { id: 'conn-eway', name: 'e-Way Bill Gateway', status: 'simulated', note: 'Generates SIM-EWB demo references' },
              { id: 'conn-plc', name: 'Shop-Floor PLC Telemetry', status: 'simulated', note: 'Synthetic machine OEE metrics' },
            ],
          },
        };

  // Unified mutation helper
  const runMutation = async (apiFn, simFn) => {
    if (mode === 'api') {
      const res = await apiFn();
      await refreshAll();
      return res;
    }
    setSimDb((prev) => simFn(prev));
    return null;
  };

  const actions = {
    createInventoryItem: (payload) =>
      runMutation(
        () => apiRequest('/inventory', { method: 'POST', body: payload, token }),
        (prev) => ({
          ...prev,
          inventory: [
            { _id: `inv-${Date.now()}`, ...payload, sku: payload.sku.toUpperCase() },
            ...prev.inventory,
          ],
        }),
      ),

    adjustStock: (id, payload) =>
      runMutation(
        () => apiRequest(`/inventory/${id}/adjust`, { method: 'POST', body: payload, token }),
        (prev) => ({
          ...prev,
          inventory: prev.inventory.map((i) => {
            if (i._id !== id) return i;
            const delta = payload.movementType === 'OUT' ? -Math.abs(payload.qty) : Math.abs(payload.qty);
            if (i.qty + delta < 0) {
              throw new Error(`Insufficient stock for ${i.sku}`);
            }
            return { ...i, qty: Number((i.qty + delta).toFixed(2)) };
          }),
        }),
      ),

    createPurchaseOrder: (payload) =>
      runMutation(
        () => apiRequest('/procurement/orders', { method: 'POST', body: payload, token }),
        (prev) => {
          const vendor = prev.vendors.find((v) => v._id === payload.vendorId);
          const item = prev.inventory.find((i) => i._id === payload.lines[0].itemId);
          const qty = Number(payload.lines[0].qty);
          const rate = Number(payload.lines[0].rate);
          const newPo = {
            _id: `po-${Date.now()}`,
            poNumber: `PO-${Math.floor(4200 + Math.random() * 5700)}`,
            vendor: vendor?._id,
            vendorName: vendor?.name || 'Vendor',
            lines: [{ item: item?._id, sku: item?.sku, description: item?.name, qty, rate }],
            totalValue: Math.round(qty * rate),
            status: 'pending',
            eta: payload.eta,
            grnPosted: false,
          };
          return { ...prev, purchaseOrders: [newPo, ...prev.purchaseOrders] };
        },
      ),

    createVendor: (payload) =>
      runMutation(
        () => apiRequest('/procurement/vendors', { method: 'POST', body: payload, token }),
        (prev) => ({
          ...prev,
          vendors: [
            { _id: `vnd-${Date.now()}`, totalSpend: 0, ...payload },
            ...prev.vendors,
          ],
        }),
      ),

    deletePurchaseOrder: (poId) =>
      runMutation(
        () => apiRequest(`/procurement/orders/${poId}`, { method: 'DELETE', token }),
        (prev) => ({
          ...prev,
          purchaseOrders: prev.purchaseOrders.filter((p) => p._id !== poId || p.grnPosted),
        }),
      ),

    postGrn: (poId) =>
      runMutation(
        () => apiRequest(`/procurement/orders/${poId}/grn`, { method: 'POST', token }),
        (prev) => {
          const po = prev.purchaseOrders.find((p) => p._id === poId);
          if (!po || po.grnPosted) return prev;
          return {
            ...prev,
            purchaseOrders: prev.purchaseOrders.map((p) =>
              p._id === poId ? { ...p, status: 'received', grnPosted: true } : p,
            ),
            inventory: prev.inventory.map((item) => {
              const line = po.lines.find((l) => l.sku === item.sku);
              return line ? { ...item, qty: item.qty + line.qty } : item;
            }),
          };
        },
      ),

    createWorkOrder: (payload) =>
      runMutation(
        () => apiRequest('/production/work-orders', { method: 'POST', body: payload, token }),
        (prev) => ({
          ...prev,
          workOrders: [
            {
              _id: `wo-${Date.now()}`,
              woNumber: `WO-${Math.floor(7300 + Math.random() * 2500)}`,
              ...payload,
              productSku: payload.productSku.toUpperCase(),
              completedQty: 0,
              scrapCount: 0,
              stage: 'Planned',
              status: 'queued',
            },
            ...prev.workOrders,
          ],
        }),
      ),

    advanceWorkOrder: (woId) =>
      runMutation(
        () => apiRequest(`/production/work-orders/${woId}/advance`, { method: 'POST', token }),
        (prev) => ({
          ...prev,
          workOrders: prev.workOrders.map((w) => {
            if (w._id !== woId) return w;
            const idx = STAGES.indexOf(w.stage);
            if (idx >= STAGES.length - 1) return w;
            const next = STAGES[idx + 1];
            const completedQty =
              next === 'Completed'
                ? w.targetQty
                : Math.round(w.targetQty * ((idx + 1) / (STAGES.length - 1)));
            return {
              ...w,
              stage: next,
              status: next === 'Completed' ? 'completed' : 'active',
              completedQty,
            };
          }),
        }),
      ),

    toggleWorkOrderHold: (woId) =>
      runMutation(
        () => apiRequest(`/production/work-orders/${woId}/hold`, { method: 'PATCH', token }),
        (prev) => ({
          ...prev,
          workOrders: prev.workOrders.map((w) =>
            w._id === woId && w.status !== 'completed'
              ? { ...w, status: w.status === 'hold' ? 'active' : 'hold' }
              : w,
          ),
        }),
      ),

    updateBom: (bomId, payload) =>
      runMutation(
        () => apiRequest(`/bom/${bomId}`, { method: 'PUT', body: payload, token }),
        (prev) => ({
          ...prev,
          boms: prev.boms.map((b) => {
            if (b._id !== bomId) return b;
            const labor = Number(payload.laborProcessCost ?? b.laborProcessCost);
            const mat = b.components.reduce((s, c) => s + c.qtyPerUnit * c.unitCost, 0);
            return {
              ...b,
              revision: payload.revision || b.revision,
              laborProcessCost: labor,
              totalUnitCost: Math.round(mat + labor),
            };
          }),
        }),
      ),

    createBom: (payload) =>
      runMutation(
        () => apiRequest('/bom', { method: 'POST', body: payload, token }),
        (prev) => {
          const mat = payload.components.reduce((s, c) => s + c.qtyPerUnit * c.unitCost, 0);
          const totalUnitCost = Math.round(mat + Number(payload.laborProcessCost || 0));
          return {
            ...prev,
            boms: [
              ...prev.boms,
              {
                _id: `bom-${Date.now()}`,
                ...payload,
                productSku: payload.productSku.toUpperCase(),
                totalUnitCost,
              },
            ],
          };
        },
      ),

    createInspection: (payload) =>
      runMutation(
        () => apiRequest('/quality/inspections', { method: 'POST', body: payload, token }),
        (prev) => {
          const passedCount = payload.sampleChecked - payload.rejectedCount;
          const yieldPct = Number(((passedCount / payload.sampleChecked) * 100).toFixed(1));
          return {
            ...prev,
            inspections: [
              {
                _id: `qc-${Date.now()}`,
                inspectionNo: `QC-${Math.floor(9200 + Math.random() * 750)}`,
                ...payload,
                passedCount,
                yieldPct,
                inspectorName: user?.name || 'QA Team',
                status: yieldPct < 95 ? 'flagged' : 'passed',
              },
              ...prev.inspections,
            ],
          };
        },
      ),

    createCapa: (payload) =>
      runMutation(
        () => apiRequest('/quality/capa', { method: 'POST', body: payload, token }),
        (prev) => ({
          ...prev,
          capa: [
            {
              _id: `cp-${Date.now()}`,
              capaNo: `CAPA-${Math.floor(310 + Math.random() * 680)}`,
              ...payload,
              status: 'open',
            },
            ...prev.capa,
          ],
        }),
      ),

    updateCapaStatus: (id, status) =>
      runMutation(
        () => apiRequest(`/quality/capa/${id}/status`, { method: 'PATCH', body: { status }, token }),
        (prev) => ({
          ...prev,
          capa: prev.capa.map((c) => (c._id === id ? { ...c, status } : c)),
        }),
      ),

    createSalesOrder: (payload) =>
      runMutation(
        () => apiRequest('/sales/orders', { method: 'POST', body: payload, token }),
        (prev) => {
          const cust = prev.customers.find((c) => c._id === payload.customerId);
          const totalValue = payload.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
          return {
            ...prev,
            salesOrders: [
              {
                _id: `so-${Date.now()}`,
                soNumber: `SO-${Math.floor(8200 + Math.random() * 1700)}`,
                customer: cust?._id,
                customerName: cust?.name || 'Customer',
                ...payload,
                totalValue: Math.round(totalValue),
              },
              ...prev.salesOrders,
            ],
          };
        },
      ),

    createLead: (payload) =>
      runMutation(
        () => apiRequest('/sales/leads', { method: 'POST', body: payload, token }),
        (prev) => ({
          ...prev,
          leads: [
            {
              _id: `ld-${Date.now()}`,
              leadNo: `LD-${Math.floor(510 + Math.random() * 480)}`,
              ...payload,
              ownerName: user?.name || 'Sales Exec',
            },
            ...prev.leads,
          ],
        }),
      ),

    createCustomer: (payload) =>
      runMutation(
        () => apiRequest('/sales/customers', { method: 'POST', body: payload, token }),
        (prev) => ({
          ...prev,
          customers: [
            {
              _id: `cus-${Date.now()}`,
              ...payload,
              accountOwner: user?.name || 'Sales Exec',
              outstandingBalance: 0,
              ltv: 0,
              health: 'new',
            },
            ...prev.customers,
          ],
        }),
      ),

    generateInvoiceFromOrder: (soId) =>
      runMutation(
        () => apiRequest(`/sales/orders/${soId}/invoice`, { method: 'POST', token }),
        (prev) => {
          const so = prev.salesOrders.find((o) => o._id === soId);
          if (!so) return prev;
          const subtotal = so.totalValue;
          const gstAmount = Math.round(subtotal * 0.18);
          const totalAmount = subtotal + gstAmount;
          const inv = {
            _id: `invf-${Date.now()}`,
            invoiceNumber: `INV-2026-${Math.floor(420 + Math.random() * 570)}`,
            customerName: so.customerName,
            soNumber: so.soNumber,
            subtotal,
            gstAmount,
            totalAmount,
            status: 'sent',
            issuedAt: new Date().toISOString(),
            dueDate: new Date(Date.now() + 30 * 86400000).toISOString(),
          };
          return { ...prev, invoices: [inv, ...prev.invoices] };
        },
      ),

    advanceLeadStage: (leadId, stage) =>
      runMutation(
        () => apiRequest(`/sales/leads/${leadId}/stage`, { method: 'PATCH', body: { stage }, token }),
        (prev) => ({
          ...prev,
          leads: prev.leads.map((l) => (l._id === leadId ? { ...l, stage } : l)),
        }),
      ),

    deleteLead: (leadId) =>
      runMutation(
        () => apiRequest(`/sales/leads/${leadId}`, { method: 'DELETE', token }),
        (prev) => ({
          ...prev,
          leads: prev.leads.filter((l) => l._id !== leadId),
        }),
      ),

    createDispatch: (payload) =>
      runMutation(
        () => apiRequest('/dispatch', { method: 'POST', body: payload, token }),
        (prev) => {
          const hasVehicle = payload.vehicleNo && payload.vehicleNo !== 'Pending Assignment';
          return {
            ...prev,
            dispatches: [
              {
                _id: `dsp-${Date.now()}`,
                dispatchNumber: `DSP-${Math.floor(6200 + Math.random() * 3700)}`,
                ...payload,
                status: hasVehicle ? 'loading' : 'planned',
                simulatedEwayRef: hasVehicle ? `SIM-EWB-${Math.floor(910000 + Math.random() * 89000)}` : 'SIM-EWB-PENDING',
                simulatedEwayStatus: hasVehicle ? 'generated' : 'pending',
              },
              ...prev.dispatches,
            ],
          };
        },
      ),

    advanceDispatch: (id) =>
      runMutation(
        () => apiRequest(`/dispatch/${id}/advance`, { method: 'POST', token }),
        (prev) => ({
          ...prev,
          dispatches: prev.dispatches.map((d) => {
            if (d._id !== id) return d;
            const idx = DISPATCH_FLOW.indexOf(d.status);
            if (idx >= DISPATCH_FLOW.length - 1) return d;
            const nextIdx = idx + 1;
            return {
              ...d,
              status: DISPATCH_FLOW[nextIdx],
              simulatedEwayStatus: EWAY_FLOW[nextIdx],
              simulatedEwayRef:
                d.simulatedEwayRef === 'SIM-EWB-PENDING'
                  ? `SIM-EWB-${Math.floor(910000 + Math.random() * 89000)}`
                  : d.simulatedEwayRef,
            };
          }),
        }),
      ),

    createExpense: (payload) =>
      runMutation(
        () => apiRequest('/finance/expenses', { method: 'POST', body: payload, token }),
        (prev) => ({
          ...prev,
          expenses: [
            {
              _id: `exp-${Date.now()}`,
              voucherNo: `EXP-${Math.floor(910 + Math.random() * 880)}`,
              ...payload,
              incurredAt: new Date().toISOString(),
              recordedBy: user?.name || 'Finance Team',
            },
            ...prev.expenses,
          ],
        }),
      ),

    markInvoicePaid: (id) =>
      runMutation(
        () => apiRequest(`/finance/invoices/${id}/status`, { method: 'PATCH', body: { status: 'paid' }, token }),
        (prev) => ({
          ...prev,
          invoices: prev.invoices.map((i) => (i._id === id ? { ...i, status: 'paid' } : i)),
        }),
      ),

    deleteExpense: (id) =>
      runMutation(
        () => apiRequest(`/finance/expenses/${id}`, { method: 'DELETE', token }),
        (prev) => ({
          ...prev,
          expenses: prev.expenses.filter((e) => e._id !== id),
        }),
      ),

    submitLeaveRequest: (payload) =>
      runMutation(
        () => apiRequest('/hr/leaves', { method: 'POST', body: payload, token }),
        (prev) => {
          const emp = prev.employees.find((e) => e._id === payload.employeeId);
          return {
            ...prev,
            leaves: [
              {
                _id: `lv-${Date.now()}`,
                requestNo: `LV-${Math.floor(210 + Math.random() * 780)}`,
                employeeName: emp?.fullName || 'Employee',
                department: emp?.department || 'Operations',
                ...payload,
                status: 'pending',
                reviewedBy: '',
              },
              ...prev.leaves,
            ],
          };
        },
      ),

    createEmployee: (payload) =>
      runMutation(
        () => apiRequest('/hr/employees', { method: 'POST', body: payload, token }),
        (prev) => ({
          ...prev,
          employees: [
            ...prev.employees,
            {
              _id: `emp-${Date.now()}`,
              empCode: `NX-E${Math.floor(200 + Math.random() * 790)}`,
              ...payload,
              attendanceStatus: 'present',
              attendancePct: 100,
            },
          ],
        }),
      ),

    decideLeave: (id, status) =>
      runMutation(
        () => apiRequest(`/hr/leaves/${id}/decision`, { method: 'PATCH', body: { status }, token }),
        (prev) => ({
          ...prev,
          leaves: prev.leaves.map((l) =>
            l._id === id ? { ...l, status, reviewedBy: user?.name || 'Manager' } : l,
          ),
        }),
      ),

    getInventoryMovements: async (itemId) => {
      if (mode === 'api') {
        const res = await apiRequest(`/inventory/${itemId}/movements`, { token });
        return res.movements || [];
      }
      const item = simDb.inventory.find((i) => i._id === itemId);
      return [
        {
          _id: 'sim-mov-1',
          refCode: 'OPEN-SIM',
          movementType: 'IN',
          qtyDelta: item?.qty || 0,
          note: 'Simulated opening balance (Offline Preview)',
          actorName: 'System Demo',
          createdAt: new Date().toISOString(),
        },
      ];
    },
  };

  return (
    <ErpDataContext.Provider value={{ data, actions, refreshAll }}>
      {children}
    </ErpDataContext.Provider>
  );
}

export function useErpData() {
  const ctx = useContext(ErpDataContext);
  if (!ctx) throw new Error('useErpData must be used inside ErpDataProvider');
  return ctx;
}
