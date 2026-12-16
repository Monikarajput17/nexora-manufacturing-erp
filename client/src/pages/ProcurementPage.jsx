import { useState } from 'react';
import { Plus, PackageCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useErpData } from '../context/ErpDataContext';
import { useToast } from '../components/ui/Toast';
import { formatDate, formatInr } from '../lib/format';
import {
  Button,
  DataTable,
  Field,
  Modal,
  PageHeader,
  Panel,
  StatusBadge,
  inputClass,
} from '../components/ui/Primitives';

export default function ProcurementPage() {
  const { can } = useAuth();
  const { data, actions } = useErpData();
  const toast = useToast();
  const canWrite = can('admin', 'inventory_manager', 'plant_manager');

  const [poOpen, setPoOpen] = useState(false);
  const [poForm, setPoForm] = useState({
    vendorId: '',
    itemId: '',
    qty: 200,
    rate: 310,
    eta: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
  });

  const openPoModal = () => {
    setPoForm({
      vendorId: data.vendors[0]?._id || '',
      itemId: data.inventory[0]?._id || '',
      qty: 200,
      rate: data.inventory[0]?.unitCost || 300,
      eta: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
    });
    setPoOpen(true);
  };

  const handleCreatePo = async (e) => {
    e.preventDefault();
    try {
      await actions.createPurchaseOrder({
        vendorId: poForm.vendorId,
        eta: poForm.eta,
        lines: [{ itemId: poForm.itemId, qty: Number(poForm.qty), rate: Number(poForm.rate) }],
      });
      toast('Purchase Order created', 'success');
      setPoOpen(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleGrn = async (po) => {
    try {
      await actions.postGrn(po._id);
      toast(`GRN posted for ${po.poNumber} — Inventory updated`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vendor Sourcing & GRN"
        title="Procurement"
        subtitle="Manage fictional Maharashtra suppliers, issue purchase orders, and post Goods Receipt Notes."
        actions={
          canWrite && (
            <Button onClick={openPoModal}>
              <Plus className="h-4 w-4" />
              Create Purchase Order
            </Button>
          )
        }
      />

      <Panel title="Purchase Orders" subtitle="Posting GRN automatically increments inventory stock">
        <DataTable
          rows={data.purchaseOrders}
          columns={[
            { key: 'poNumber', label: 'PO #', render: (r) => <span className="font-mono text-xs text-teal-300">{r.poNumber}</span> },
            { key: 'vendorName', label: 'Supplier' },
            {
              key: 'lines',
              label: 'Line Items',
              render: (r) => r.lines.map((l) => `${l.description} (${l.qty})`).join(', '),
            },
            { key: 'totalValue', label: 'Value', render: (r) => <span className="tabular-nums">{formatInr(r.totalValue)}</span> },
            { key: 'eta', label: 'ETA', render: (r) => formatDate(r.eta) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'action',
              label: 'GRN',
              render: (r) =>
                r.grnPosted ? (
                  <span className="text-xs text-slate-500">Posted</span>
                ) : canWrite ? (
                  <Button variant="secondary" className="px-2.5 py-1 text-xs" onClick={() => handleGrn(r)}>
                    <PackageCheck className="h-3.5 w-3.5" />
                    Post GRN
                  </Button>
                ) : (
                  <span className="text-xs text-slate-500">Read-only</span>
                ),
            },
          ]}
        />
      </Panel>

      <Panel title="Approved Vendor Directory" subtitle="Synthetic Pune & Western India supplier base">
        <DataTable
          rows={data.vendors}
          columns={[
            { key: 'code', label: 'Code', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
            { key: 'name', label: 'Vendor Name', render: (r) => <span className="font-medium text-white">{r.name}</span> },
            { key: 'city', label: 'Location' },
            { key: 'category', label: 'Category' },
            { key: 'onTimeRate', label: 'On-Time %', render: (r) => `${r.onTimeRate}%` },
            { key: 'totalSpend', label: 'YTD Spend', render: (r) => formatInr(r.totalSpend) },
            { key: 'status', label: 'Tier', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Panel>

      <Modal open={poOpen} title="Issue Purchase Order" onClose={() => setPoOpen(false)}>
        <form onSubmit={handleCreatePo} className="space-y-3">
          <Field label="Supplier">
            <select value={poForm.vendorId} onChange={(e) => setPoForm({ ...poForm, vendorId: e.target.value })} className={inputClass}>
              {data.vendors.map((v) => (
                <option key={v._id} value={v._id}>{v.name} ({v.city})</option>
              ))}
            </select>
          </Field>
          <Field label="Inventory Item">
            <select
              value={poForm.itemId}
              onChange={(e) => {
                const chosen = data.inventory.find((i) => i._id === e.target.value);
                setPoForm({ ...poForm, itemId: e.target.value, rate: chosen?.unitCost || poForm.rate });
              }}
              className={inputClass}
            >
              {data.inventory.map((i) => (
                <option key={i._id} value={i._id}>{i.sku} — {i.name}</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Quantity">
              <input type="number" min="1" required value={poForm.qty} onChange={(e) => setPoForm({ ...poForm, qty: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Unit Rate (INR)">
              <input type="number" min="1" required value={poForm.rate} onChange={(e) => setPoForm({ ...poForm, rate: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Expected ETA">
              <input type="date" required value={poForm.eta} onChange={(e) => setPoForm({ ...poForm, eta: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setPoOpen(false)}>Cancel</Button>
            <Button type="submit">Create Purchase Order</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
