import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { createInitialSimulatedDataset } from '../data/simulatedData';
import { buildSimMaterialPlan, buildSimulatedView, simMutators } from '../data/simulatedStore';
import { useAuth } from './AuthContext';

const ErpDataContext = createContext(null);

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
    users: [],
    systemSettings: null,
  });

  const refreshAll = useCallback(async () => {
    if (!isAuthenticated || mode !== 'api' || !token) return;
    setApiState((s) => ({ ...s, loading: true, error: null }));
    try {
      const [dashboard, inv, vnd, po, wo, bom, insp, capa, cus, ld, so, dsp, fin, emp, lv, sys, usrRes] =
        await Promise.all([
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
          user?.role === 'admin' ? apiRequest('/auth/users', { token }).catch(() => ({ users: [] })) : Promise.resolve({ users: [] }),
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
        users: usrRes.users || [],
        systemSettings: sys,
      });
    } catch (err) {
      setApiState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, [isAuthenticated, mode, token, user?.role]);

  useEffect(() => {
    if (isAuthenticated && mode === 'api') {
      refreshAll();
    }
  }, [isAuthenticated, mode, refreshAll]);

  const data = mode === 'api' ? apiState : buildSimulatedView(simDb);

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
      runMutation(() => apiRequest('/inventory', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createInventoryItem(p, payload, user?.name),
      ),
    updateInventoryItem: (id, payload) =>
      runMutation(() => apiRequest(`/inventory/${id}`, { method: 'PATCH', body: payload, token }), (p) =>
        simMutators.updateInventoryItem(p, id, payload),
      ),
    adjustStock: (id, payload) =>
      runMutation(() => apiRequest(`/inventory/${id}/adjust`, { method: 'POST', body: payload, token }), (p) =>
        simMutators.adjustStock(p, id, payload, user?.name),
      ),
    createPurchaseOrder: (payload) =>
      runMutation(() => apiRequest('/procurement/orders', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createPurchaseOrder(p, payload),
      ),
    updatePurchaseOrderStatus: (poId, status) =>
      runMutation(() => apiRequest(`/procurement/orders/${poId}/status`, { method: 'PATCH', body: { status }, token }), (p) =>
        simMutators.updatePurchaseOrderStatus(p, poId, status),
      ),
    createVendor: (payload) =>
      runMutation(() => apiRequest('/procurement/vendors', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createVendor(p, payload),
      ),
    updateVendor: (id, payload) =>
      runMutation(() => apiRequest(`/procurement/vendors/${id}`, { method: 'PATCH', body: payload, token }), (p) =>
        simMutators.updateVendor(p, id, payload),
      ),
    deletePurchaseOrder: (poId) =>
      runMutation(() => apiRequest(`/procurement/orders/${poId}`, { method: 'DELETE', token }), (p) =>
        simMutators.deletePurchaseOrder(p, poId),
      ),
    postGrn: (poId) =>
      runMutation(() => apiRequest(`/procurement/orders/${poId}/grn`, { method: 'POST', token }), (p) =>
        simMutators.postGrn(p, poId, user?.name),
      ),
    createWorkOrder: (payload) =>
      runMutation(() => apiRequest('/production/work-orders', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createWorkOrder(p, payload),
      ),
    advanceWorkOrder: (woId) =>
      runMutation(() => apiRequest(`/production/work-orders/${woId}/advance`, { method: 'POST', token }), (p) =>
        simMutators.advanceWorkOrder(p, woId, user?.name),
      ),
    getWorkOrderMaterials: async (woId) => {
      if (mode === 'api') {
        return apiRequest(`/production/work-orders/${woId}/materials`, { token });
      }
      const wo = simDb.workOrders.find((w) => w._id === woId);
      if (!wo) throw new Error('Work order not found');
      const plan = buildSimMaterialPlan(simDb, wo);
      return {
        woNumber: wo.woNumber,
        productSku: wo.productSku,
        targetQty: wo.targetQty,
        materialsPosted: Boolean(wo.materialsPosted),
        finishedGoodsPosted: Boolean(wo.finishedGoodsPosted),
        ...plan,
      };
    },
    toggleWorkOrderHold: (woId) =>
      runMutation(() => apiRequest(`/production/work-orders/${woId}/hold`, { method: 'PATCH', token }), (p) =>
        simMutators.toggleWorkOrderHold(p, woId),
      ),
    updateBom: (bomId, payload) =>
      runMutation(() => apiRequest(`/bom/${bomId}`, { method: 'PUT', body: payload, token }), (p) =>
        simMutators.updateBom(p, bomId, payload),
      ),
    createBom: (payload) =>
      runMutation(() => apiRequest('/bom', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createBom(p, payload),
      ),
    createInspection: (payload) =>
      runMutation(() => apiRequest('/quality/inspections', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createInspection(p, payload, user?.name),
      ),
    createCapa: (payload) =>
      runMutation(() => apiRequest('/quality/capa', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createCapa(p, payload),
      ),
    updateCapaStatus: (id, status) =>
      runMutation(() => apiRequest(`/quality/capa/${id}/status`, { method: 'PATCH', body: { status }, token }), (p) =>
        simMutators.updateCapaStatus(p, id, status),
      ),
    createSalesOrder: (payload) =>
      runMutation(() => apiRequest('/sales/orders', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createSalesOrder(p, payload),
      ),
    updateSalesOrderStatus: (soId, status) =>
      runMutation(() => apiRequest(`/sales/orders/${soId}/status`, { method: 'PATCH', body: { status }, token }), (p) =>
        simMutators.updateSalesOrderStatus(p, soId, status),
      ),
    createLead: (payload) =>
      runMutation(() => apiRequest('/sales/leads', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createLead(p, payload, user?.name),
      ),
    createCustomer: (payload) =>
      runMutation(() => apiRequest('/sales/customers', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createCustomer(p, payload, user?.name),
      ),
    updateCustomer: (id, payload) =>
      runMutation(() => apiRequest(`/sales/customers/${id}`, { method: 'PATCH', body: payload, token }), (p) =>
        simMutators.updateCustomer(p, id, payload),
      ),
    generateInvoiceFromOrder: (soId) =>
      runMutation(() => apiRequest(`/sales/orders/${soId}/invoice`, { method: 'POST', token }), (p) =>
        simMutators.generateInvoiceFromOrder(p, soId),
      ),
    advanceLeadStage: (leadId, stage) =>
      runMutation(() => apiRequest(`/sales/leads/${leadId}/stage`, { method: 'PATCH', body: { stage }, token }), (p) =>
        simMutators.advanceLeadStage(p, leadId, stage),
      ),
    deleteLead: (leadId) =>
      runMutation(() => apiRequest(`/sales/leads/${leadId}`, { method: 'DELETE', token }), (p) =>
        simMutators.deleteLead(p, leadId),
      ),
    createDispatch: (payload) =>
      runMutation(() => apiRequest('/dispatch', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createDispatch(p, payload),
      ),
    advanceDispatch: (id) =>
      runMutation(() => apiRequest(`/dispatch/${id}/advance`, { method: 'POST', token }), (p) =>
        simMutators.advanceDispatch(p, id),
      ),
    createExpense: (payload) =>
      runMutation(() => apiRequest('/finance/expenses', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createExpense(p, payload, user?.name),
      ),
    updateInvoiceStatus: (id, status) =>
      runMutation(() => apiRequest(`/finance/invoices/${id}/status`, { method: 'PATCH', body: { status }, token }), (p) =>
        simMutators.updateInvoiceStatus(p, id, status),
      ),
    markInvoicePaid: (id) =>
      runMutation(() => apiRequest(`/finance/invoices/${id}/status`, { method: 'PATCH', body: { status: 'paid' }, token }), (p) =>
        simMutators.markInvoicePaid(p, id),
      ),
    deleteExpense: (id) =>
      runMutation(() => apiRequest(`/finance/expenses/${id}`, { method: 'DELETE', token }), (p) =>
        simMutators.deleteExpense(p, id),
      ),
    submitLeaveRequest: (payload) =>
      runMutation(() => apiRequest('/hr/leaves', { method: 'POST', body: payload, token }), (p) =>
        simMutators.submitLeaveRequest(p, payload),
      ),
    createEmployee: (payload) =>
      runMutation(() => apiRequest('/hr/employees', { method: 'POST', body: payload, token }), (p) =>
        simMutators.createEmployee(p, payload),
      ),
    updateEmployee: (id, payload) =>
      runMutation(() => apiRequest(`/hr/employees/${id}`, { method: 'PATCH', body: payload, token }), (p) =>
        simMutators.updateEmployee(p, id, payload),
      ),
    decideLeave: (id, status) =>
      runMutation(() => apiRequest(`/hr/leaves/${id}/decision`, { method: 'PATCH', body: { status }, token }), (p) =>
        simMutators.decideLeave(p, id, status, user?.name),
      ),
    registerUser: (payload) =>
      runMutation(() => apiRequest('/auth/register', { method: 'POST', body: payload, token }), (p) =>
        simMutators.registerUser(p, payload),
      ),
    toggleUserStatus: (userId, isActive) =>
      runMutation(() => apiRequest(`/auth/users/${userId}/status`, { method: 'PATCH', body: { isActive }, token }), (p) =>
        simMutators.toggleUserStatus(p, userId, isActive),
      ),
    updateUserRole: (userId, role) =>
      runMutation(() => apiRequest(`/auth/users/${userId}/role`, { method: 'PATCH', body: { role }, token }), (p) =>
        simMutators.updateUserRole(p, userId, role),
      ),
    updateSystemSettings: (payload) =>
      runMutation(() => apiRequest('/settings/system', { method: 'PUT', body: payload, token }), (p) =>
        simMutators.updateSystemSettings(p, payload),
      ),
    getInventoryMovements: async (itemId) => {
      if (mode === 'api') {
        const res = await apiRequest(`/inventory/${itemId}/movements`, { token });
        return res.movements || [];
      }
      const item = simDb.inventory.find((i) => i._id === itemId);
      const recorded = (simDb.movements || []).filter((m) => m.item === itemId || m.itemSku === item?.sku);
      return recorded.length > 0
        ? recorded
        : [
            {
              _id: 'sim-mov-opening',
              refCode: 'OPEN-SIM',
              movementType: 'IN',
              qtyDelta: item?.qty || 0,
              note: 'Opening synthetic balance (Offline Preview — no API persistence)',
              actorName: 'Offline Preview',
              createdAt: new Date().toISOString(),
            },
          ];
    },
  };

  return <ErpDataContext.Provider value={{ data, actions, refreshAll }}>{children}</ErpDataContext.Provider>;
}

export function useErpData() {
  const ctx = useContext(ErpDataContext);
  if (!ctx) throw new Error('useErpData must be used inside ErpDataProvider');
  return ctx;
}
