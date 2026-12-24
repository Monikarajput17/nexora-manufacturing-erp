import { useState } from 'react';
import { Plus, PackageCheck, Trash2, ShoppingBag, Building2, CheckCircle2, Pencil } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useErpData } from '../context/ErpDataContext';
import { useToast } from '../components/ui/Toast';
import { formatDate, formatInr, formatNumber, futureIsoDate } from '../lib/format';
import {
  Button,
  DataTable,
  Field,
  MetricCard,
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
  const canDeletePo = can('admin', 'inventory_manager');

  const [vendorOpen, setVendorOpen] = useState(false);
  const [vendorForm, setVendorForm] = useState({
    code: '',
    name: '',
    city: 'Pune, MH',
    category: 'Alloy Steel & Forgings',
    rating: 4.5,
    onTimeRate: 92,
    status: 'active',
  });

  const [editVendor, setEditVendor] = useState(null);
  const [editVendorForm, setEditVendorForm] = useState({});

  const [poOpen, setPoOpen] = useState(false);
  const [poForm, setPoForm] = useState(() => ({
    vendorId: '',
    itemId: '',
    qty: 200,
    rate: 310,
    eta: futureIsoDate(5),
  }));

  const openPoModal = () => {
    setPoForm({
      vendorId: data.vendors[0]?._id || '',
      itemId: data.inventory[0]?._id || '',
      qty: 200,
      rate: data.inventory[0]?.unitCost || 300,
      eta: futureIsoDate(5),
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

  const handleCreateVendor = async (e) => {
    e.preventDefault();
    try {
      await actions.createVendor({
        ...vendorForm,
        rating: Number(vendorForm.rating),
        onTimeRate: Number(vendorForm.onTimeRate),
      });
      toast(`Added supplier ${vendorForm.name}`, 'success');
      setVendorForm({ code: '', name: '', city: 'Pune, MH', category: 'Alloy Steel & Forgings', rating: 4.5, onTimeRate: 92, status: 'active' });
      setVendorOpen(false);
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
            <>
              <Button variant="secondary" onClick={() => setVendorOpen(true)}>
                <Plus className="h-4 w-4" />
                Add Supplier
              </Button>
              <Button onClick={openPoModal}>
                <Plus className="h-4 w-4" />
                Create Purchase Order
              </Button>
            </>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Open Purchase Orders"
          value={formatNumber(data.purchaseOrders.filter((p) => !p.grnPosted).length)}
          hint="Pending supplier delivery / GRN"
          tone="ochre"
          icon={ShoppingBag}
        />
        <MetricCard
          label="Open PO Value"
          value={formatInr(data.purchaseOrders.filter((p) => !p.grnPosted).reduce((s, p) => s + p.totalValue, 0))}
          hint="Committed procurement spend"
          tone="sky"
          icon={CheckCircle2}
        />
        <MetricCard
          label="Approved Suppliers"
          value={formatNumber(data.vendors.length)}
          hint="Synthetic Maharashtra vendor base"
          tone="teal"
          icon={Building2}
        />
      </div>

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
            {
              key: 'status',
              label: 'Status',
              render: (r) =>
                r.grnPosted || !canWrite ? (
                  <StatusBadge status={r.status} />
                ) : (
                  <select
                    aria-label={`Status for ${r.poNumber}`}
                    value={r.status}
                    onChange={async (e) => {
                      try {
                        await actions.updatePurchaseOrderStatus(r._id, e.target.value);
                        toast(`Updated ${r.poNumber} status to ${e.target.value}`, 'success');
                      } catch (err) {
                        toast(err.message, 'error');
                      }
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                  >
                    <option value="draft">draft</option>
                    <option value="pending">pending</option>
                    <option value="approved">approved</option>
                    <option value="in-transit">in-transit</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                ),
            },
            {
              key: 'action',
              label: 'GRN / Manage',
              render: (r) =>
                r.grnPosted ? (
                  <span className="text-xs text-slate-500">Posted</span>
                ) : r.status === 'cancelled' ? (
                  canDeletePo ? (
                    <Button
                      variant="danger"
                      className="px-2 py-1 text-xs"
                      aria-label={`Delete ${r.poNumber}`}
                      onClick={async () => {
                        try {
                          await actions.deletePurchaseOrder(r._id);
                          toast(`Deleted ${r.poNumber}`, 'info');
                        } catch (err) {
                          toast(err.message, 'error');
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-500">Cancelled</span>
                  )
                ) : (
                  <div className="flex items-center gap-1.5">
                    {canWrite ? (
                      <Button variant="secondary" className="px-2.5 py-1 text-xs" onClick={() => handleGrn(r)}>
                        <PackageCheck className="h-3.5 w-3.5" />
                        Post GRN
                      </Button>
                    ) : (
                      <span className="text-xs text-slate-500">Read-only</span>
                    )}
                    {canDeletePo && (
                      <Button
                        variant="danger"
                        className="px-2 py-1 text-xs"
                        aria-label={`Delete ${r.poNumber}`}
                        onClick={async () => {
                          try {
                            await actions.deletePurchaseOrder(r._id);
                            toast(`Deleted ${r.poNumber}`, 'info');
                          } catch (err) {
                            toast(err.message, 'error');
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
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
            {
              key: 'action',
              label: 'Edit',
              render: (r) =>
                canWrite ? (
                  <Button
                    variant="secondary"
                    className="px-2 py-1 text-xs"
                    aria-label={`Edit ${r.code}`}
                    onClick={() => {
                      setEditVendor(r);
                      setEditVendorForm({
                        name: r.name,
                        city: r.city,
                        category: r.category,
                        onTimeRate: r.onTimeRate,
                        status: r.status,
                      });
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <span className="text-xs text-slate-500">—</span>
                ),
            },
          ]}
        />
      </Panel>

      <Modal open={Boolean(editVendor)} title={`Edit Supplier — ${editVendor?.code || ''}`} onClose={() => setEditVendor(null)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await actions.updateVendor(editVendor._id, {
                ...editVendorForm,
                onTimeRate: Number(editVendorForm.onTimeRate),
              });
              toast(`Updated supplier ${editVendorForm.name}`, 'success');
              setEditVendor(null);
            } catch (err) {
              toast(err.message, 'error');
            }
          }}
          className="space-y-3"
        >
          <Field label="Supplier Name">
            <input required value={editVendorForm.name || ''} onChange={(e) => setEditVendorForm({ ...editVendorForm, name: e.target.value })} className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="City">
              <input required value={editVendorForm.city || ''} onChange={(e) => setEditVendorForm({ ...editVendorForm, city: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Category">
              <input required value={editVendorForm.category || ''} onChange={(e) => setEditVendorForm({ ...editVendorForm, category: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="On-Time %">
              <input type="number" min="0" max="100" required value={editVendorForm.onTimeRate ?? 90} onChange={(e) => setEditVendorForm({ ...editVendorForm, onTimeRate: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Tier Status">
              <select value={editVendorForm.status || 'active'} onChange={(e) => setEditVendorForm({ ...editVendorForm, status: e.target.value })} className={inputClass}>
                <option value="preferred">preferred</option>
                <option value="active">active</option>
                <option value="watch">watch</option>
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditVendor(null)}>Cancel</Button>
            <Button type="submit">Save Supplier</Button>
          </div>
        </form>
      </Modal>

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

      <Modal open={vendorOpen} title="Register Fictional Supplier" onClose={() => setVendorOpen(false)}>
        <form onSubmit={handleCreateVendor} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Vendor Code">
              <input required value={vendorForm.code} onChange={(e) => setVendorForm({ ...vendorForm, code: e.target.value })} className={inputClass} placeholder="VND-108" />
            </Field>
            <Field label="City">
              <input required value={vendorForm.city} onChange={(e) => setVendorForm({ ...vendorForm, city: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Field label="Supplier Name">
            <input required value={vendorForm.name} onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })} className={inputClass} placeholder="Fictional supplier name" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <input required value={vendorForm.category} onChange={(e) => setVendorForm({ ...vendorForm, category: e.target.value })} className={inputClass} />
            </Field>
            <Field label="On-Time %">
              <input type="number" min="0" max="100" required value={vendorForm.onTimeRate} onChange={(e) => setVendorForm({ ...vendorForm, onTimeRate: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setVendorOpen(false)}>Cancel</Button>
            <Button type="submit">Add Supplier</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
