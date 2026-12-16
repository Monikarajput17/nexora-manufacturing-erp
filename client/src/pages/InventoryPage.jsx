import { useMemo, useState } from 'react';
import { Plus, ArrowUpDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useErpData } from '../context/ErpDataContext';
import { useToast } from '../components/ui/Toast';
import { formatInr, formatNumber } from '../lib/format';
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

const INITIAL_ITEM = {
  sku: '',
  name: '',
  category: 'Alloy Steel',
  itemType: 'raw',
  qty: 100,
  unit: 'kg',
  reorderLevel: 50,
  unitCost: 250,
  warehouseCode: 'WH-CHK-01',
  locationBin: 'A-01',
};

export default function InventoryPage() {
  const { can } = useAuth();
  const { data, actions } = useErpData();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [warehouseFilter, setWarehouseFilter] = useState('all');

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_ITEM);

  const [adjustItem, setAdjustItem] = useState(null);
  const [adjForm, setAdjForm] = useState({
    movementType: 'IN',
    qty: 50,
    refCode: 'ADJ-MANUAL',
    note: 'Cycle verification',
  });

  const canWrite = can('admin', 'inventory_manager', 'plant_manager');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.inventory.filter((item) => {
      if (typeFilter !== 'all' && item.itemType !== typeFilter) return false;
      if (warehouseFilter !== 'all' && item.warehouseCode !== warehouseFilter) return false;
      if (
        q &&
        !item.sku.toLowerCase().includes(q) &&
        !item.name.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data.inventory, search, typeFilter, warehouseFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await actions.createInventoryItem({
        ...form,
        qty: Number(form.qty),
        reorderLevel: Number(form.reorderLevel),
        unitCost: Number(form.unitCost),
      });
      toast(`Added SKU ${form.sku.toUpperCase()}`, 'success');
      setForm(INITIAL_ITEM);
      setAddOpen(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    try {
      await actions.adjustStock(adjustItem._id, {
        ...adjForm,
        qty: Number(adjForm.qty),
      });
      toast(`Updated stock for ${adjustItem.sku}`, 'success');
      setAdjustItem(null);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Materials & Warehousing"
        title="Inventory Management"
        subtitle="Raw alloy stock, components, consumables, and finished valves across Pune warehouses."
        actions={
          canWrite && (
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Inventory SKU
            </Button>
          )
        }
      />

      <Panel>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, item name, or category..."
            className={inputClass}
          />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={inputClass}
            aria-label="Filter by item type"
          >
            <option value="all">All Types</option>
            <option value="raw">Raw Material</option>
            <option value="component">Component</option>
            <option value="consumable">Consumable</option>
            <option value="finished">Finished Goods</option>
          </select>
          <select
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            className={inputClass}
            aria-label="Filter by warehouse"
          >
            <option value="all">All Pune Warehouses</option>
            <option value="WH-CHK-01">WH-CHK-01 (Chakan Raw)</option>
            <option value="WH-BHS-01">WH-BHS-01 (Bhosari Components)</option>
            <option value="WH-FG-01">WH-FG-01 (Finished Goods)</option>
            <option value="WH-QA-01">WH-QA-01 (QA Quarantine)</option>
          </select>
        </div>

        <DataTable
          rows={filtered}
          columns={[
            { key: 'sku', label: 'SKU', render: (r) => <span className="font-mono text-xs text-teal-300">{r.sku}</span> },
            {
              key: 'name',
              label: 'Item Description',
              render: (r) => (
                <div>
                  <div className="font-medium text-white">{r.name}</div>
                  <div className="text-xs text-slate-400">{r.category} · Bin {r.locationBin}</div>
                </div>
              ),
            },
            { key: 'warehouseCode', label: 'Warehouse' },
            {
              key: 'qty',
              label: 'On Hand',
              render: (r) => (
                <span className="tabular-nums font-medium">
                  {formatNumber(r.qty)} {r.unit}
                </span>
              ),
            },
            {
              key: 'reorderLevel',
              label: 'Reorder Min',
              render: (r) => `${formatNumber(r.reorderLevel)} ${r.unit}`,
            },
            {
              key: 'totalValue',
              label: 'Valuation',
              render: (r) => <span className="tabular-nums">{formatInr(r.totalValue)}</span>,
            },
            { key: 'stockStatus', label: 'Status', render: (r) => <StatusBadge status={r.stockStatus} /> },
            {
              key: 'actions',
              label: 'Action',
              render: (r) =>
                canWrite ? (
                  <Button
                    variant="secondary"
                    className="px-2.5 py-1 text-xs"
                    onClick={() => {
                      setAdjustItem(r);
                      setAdjForm({ movementType: 'IN', qty: 25, refCode: 'ADJ-PUNE', note: 'Stock adjustment' });
                    }}
                  >
                    <ArrowUpDown className="h-3.5 w-3.5" />
                    Adjust
                  </Button>
                ) : (
                  <span className="text-xs text-slate-500">Read-only</span>
                ),
            },
          ]}
        />
      </Panel>

      <Modal open={addOpen} title="Register New Inventory SKU" onClose={() => setAddOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="SKU Code">
              <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className={inputClass} placeholder="RM-BRZ-03" />
            </Field>
            <Field label="Item Type">
              <select value={form.itemType} onChange={(e) => setForm({ ...form, itemType: e.target.value })} className={inputClass}>
                <option value="raw">Raw</option>
                <option value="component">Component</option>
                <option value="consumable">Consumable</option>
                <option value="finished">Finished</option>
              </select>
            </Field>
          </div>
          <Field label="Item Name">
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} placeholder="Phosphor Bronze Bushing" />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Category">
              <input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Warehouse">
              <select value={form.warehouseCode} onChange={(e) => setForm({ ...form, warehouseCode: e.target.value })} className={inputClass}>
                <option value="WH-CHK-01">WH-CHK-01</option>
                <option value="WH-BHS-01">WH-BHS-01</option>
                <option value="WH-FG-01">WH-FG-01</option>
                <option value="WH-QA-01">WH-QA-01</option>
              </select>
            </Field>
            <Field label="Unit">
              <input required value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Initial Qty">
              <input type="number" min="0" required value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Reorder Level">
              <input type="number" min="0" required value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Unit Cost (INR)">
              <input type="number" min="0" required value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit">Create SKU</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(adjustItem)}
        title={`Adjust Stock — ${adjustItem?.sku || ''}`}
        onClose={() => setAdjustItem(null)}
      >
        <form onSubmit={handleAdjust} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Movement Type">
              <select
                value={adjForm.movementType}
                onChange={(e) => setAdjForm({ ...adjForm, movementType: e.target.value })}
                className={inputClass}
              >
                <option value="IN">IN (Receipt)</option>
                <option value="OUT">OUT (Issue)</option>
                <option value="ADJ">ADJ (Audit)</option>
              </select>
            </Field>
            <Field label={`Quantity (${adjustItem?.unit || ''})`}>
              <input
                type="number"
                min="0.01"
                step="any"
                required
                value={adjForm.qty}
                onChange={(e) => setAdjForm({ ...adjForm, qty: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Reference Code">
            <input required value={adjForm.refCode} onChange={(e) => setAdjForm({ ...adjForm, refCode: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Note">
            <input value={adjForm.note} onChange={(e) => setAdjForm({ ...adjForm, note: e.target.value })} className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAdjustItem(null)}>Cancel</Button>
            <Button type="submit">Apply Adjustment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
