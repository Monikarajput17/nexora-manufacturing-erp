import { useState } from 'react';
import { Plus, Layers, Pencil } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useErpData } from '../context/ErpDataContext';
import { useToast } from '../components/ui/Toast';
import { formatInr } from '../lib/format';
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

export default function BomPage() {
  const { can } = useAuth();
  const { data, actions } = useErpData();
  const toast = useToast();
  const canWrite = can('admin', 'plant_manager', 'inventory_manager');

  const [selectedSku, setSelectedSku] = useState('');
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ revision: '', laborProcessCost: 0 });
  const [form, setForm] = useState({
    productSku: 'NX-CPL-310',
    productName: 'Stainless Quick-Lock Coupling QC-310',
    revision: 'Rev 1.0',
    laborProcessCost: 480,
    materialSku: 'RM-SS316-01',
    materialName: 'SS-316L Forged Bar 50mm',
    qtyPerUnit: 2.5,
    unit: 'kg',
    unitCost: 310,
  });

  const activeBom =
    data.boms.find((b) => b.productSku === selectedSku) || data.boms[0] || null;

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await actions.createBom({
        productSku: form.productSku,
        productName: form.productName,
        revision: form.revision,
        laborProcessCost: Number(form.laborProcessCost),
        components: [
          {
            materialSku: form.materialSku,
            materialName: form.materialName,
            category: 'Raw Material',
            qtyPerUnit: Number(form.qtyPerUnit),
            unit: form.unit,
            unitCost: Number(form.unitCost),
          },
        ],
      });
      toast(`Created BOM for ${form.productSku.toUpperCase()}`, 'success');
      setSelectedSku(form.productSku.toUpperCase());
      setOpen(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Engineering & Cost Roll-Up"
        title="Bill of Materials (BOM)"
        subtitle="Component structures, unit cost roll-up, and live buildable capacity verified against inventory."
        actions={
          canWrite && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              New BOM Revision
            </Button>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Product Assemblies" subtitle="Select a BOM to inspect component stock readiness">
          <div className="space-y-2.5">
            {data.boms.map((b) => {
              const selected = activeBom?.productSku === b.productSku;
              return (
                <button
                  key={b.productSku}
                  type="button"
                  onClick={() => setSelectedSku(b.productSku)}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    selected
                      ? 'border-teal-500/60 bg-teal-500/10'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-teal-300">{b.productSku}</span>
                    <span className="text-xs text-slate-400">{b.revision}</span>
                  </div>
                  <div className="mt-1 font-medium text-white">{b.productName}</div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                    <span>Unit Cost: {formatInr(b.totalUnitCost)}</span>
                    <span className="text-teal-300">Buildable: {b.maxBuildableUnits} pcs</span>
                  </div>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel
          title={activeBom ? `${activeBom.productName} (${activeBom.revision})` : 'BOM Detail'}
          subtitle={
            activeBom
              ? `Material + Labor/Process Cost: ${formatInr(activeBom.totalUnitCost)} / unit · Max buildable from current stock: ${activeBom.maxBuildableUnits} units`
              : ''
          }
          action={
            canWrite &&
            activeBom && (
              <Button
                variant="secondary"
                className="px-3 py-1.5 text-xs"
                onClick={() => {
                  setEditForm({
                    revision: activeBom.revision,
                    laborProcessCost: activeBom.laborProcessCost,
                  });
                  setEditOpen(true);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
                Update BOM
              </Button>
            )
          }
          className="lg:col-span-2"
        >
          {activeBom ? (
            <div className="space-y-4">
              <DataTable
                rows={activeBom.components}
                columns={[
                  { key: 'materialSku', label: 'Material SKU', render: (c) => <span className="font-mono text-xs text-teal-300">{c.materialSku}</span> },
                  { key: 'materialName', label: 'Component / Material' },
                  { key: 'category', label: 'Category' },
                  { key: 'qtyPerUnit', label: 'Qty / Unit', render: (c) => `${c.qtyPerUnit} ${c.unit}` },
                  { key: 'unitCost', label: 'Ext. Cost', render: (c) => formatInr(c.qtyPerUnit * c.unitCost) },
                  {
                    key: 'availableQty',
                    label: 'In Stock',
                    render: (c) => (
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums">{c.availableQty ?? '—'}</span>
                        <StatusBadge status={c.inStock ? 'optimal' : 'critical'} />
                      </div>
                    ),
                  },
                ]}
              />
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm">
                <div className="flex items-center gap-2 text-slate-300">
                  <Layers className="h-4 w-4 text-teal-400" />
                  Labor & CNC Process Allocation: <strong>{formatInr(activeBom.laborProcessCost)}</strong>
                </div>
                <div className="text-base font-bold text-teal-300 tabular-nums">
                  Total Unit BOM Cost: {formatInr(activeBom.totalUnitCost)}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-sm text-slate-400">No BOM selected.</div>
          )}
        </Panel>
      </div>

      <Modal open={open} title="Create Bill of Materials" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Product SKU">
              <input required value={form.productSku} onChange={(e) => setForm({ ...form, productSku: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Revision">
              <input required value={form.revision} onChange={(e) => setForm({ ...form, revision: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Field label="Product Name">
            <input required value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Labor & Process Cost per Unit (INR)">
            <input type="number" min="0" required value={form.laborProcessCost} onChange={(e) => setForm({ ...form, laborProcessCost: e.target.value })} className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Primary Material SKU">
              <input required value={form.materialSku} onChange={(e) => setForm({ ...form, materialSku: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Material Name">
              <input required value={form.materialName} onChange={(e) => setForm({ ...form, materialName: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Qty / Unit">
              <input type="number" step="0.01" min="0.01" required value={form.qtyPerUnit} onChange={(e) => setForm({ ...form, qtyPerUnit: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Unit">
              <input required value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Unit Cost (INR)">
              <input type="number" min="0" required value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save BOM</Button>
          </div>
        </form>
      </Modal>

      <Modal open={editOpen} title={`Update BOM — ${activeBom?.productSku || ''}`} onClose={() => setEditOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await actions.updateBom(activeBom._id, {
                revision: editForm.revision,
                laborProcessCost: Number(editForm.laborProcessCost),
              });
              toast(`Updated ${activeBom.productSku} (${editForm.revision})`, 'success');
              setEditOpen(false);
            } catch (err) {
              toast(err.message, 'error');
            }
          }}
          className="space-y-3"
        >
          <Field label="Revision">
            <input required value={editForm.revision} onChange={(e) => setEditForm({ ...editForm, revision: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Labor & CNC Process Cost (INR)">
            <input type="number" min="0" required value={editForm.laborProcessCost} onChange={(e) => setEditForm({ ...editForm, laborProcessCost: e.target.value })} className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button type="submit">Update Cost Roll-Up</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
