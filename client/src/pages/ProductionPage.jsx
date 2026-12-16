import { useState } from 'react';
import { Plus, FastForward, PauseCircle, PlayCircle, Factory, CheckCircle2, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useErpData } from '../context/ErpDataContext';
import { useToast } from '../components/ui/Toast';
import { formatDate, formatNumber } from '../lib/format';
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

export default function ProductionPage() {
  const { can } = useAuth();
  const { data, actions } = useErpData();
  const toast = useToast();
  const canCreate = can('admin', 'plant_manager');
  const canAdvance = can('admin', 'plant_manager', 'qa_lead');

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    productSku: 'NX-VLV-100',
    productName: 'Nexora Servo Control Valve NV-100',
    targetQty: 50,
    lineName: 'Line P2 — Valve Assembly',
    priority: 'high',
    dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await actions.createWorkOrder({
        ...form,
        targetQty: Number(form.targetQty),
      });
      toast('Work Order scheduled', 'success');
      setOpen(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleAdvance = async (wo) => {
    try {
      await actions.advanceWorkOrder(wo._id);
      toast(`Advanced ${wo.woNumber} to next stage`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Shop-Floor Scheduling"
        title="Production Planning"
        subtitle="Track work orders across Pune machining, valve assembly, calibration, and hydrostatic testing lines."
        actions={
          canCreate && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Schedule Work Order
            </Button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Active / Queued WOs"
          value={formatNumber(data.workOrders.filter((w) => w.status === 'active' || w.status === 'queued').length)}
          hint="In progress across 4 Pune lines"
          tone="teal"
          icon={Factory}
        />
        <MetricCard
          label="Completed WOs"
          value={formatNumber(data.workOrders.filter((w) => w.status === 'completed').length)}
          hint="Passed final testing stage"
          tone="sky"
          icon={CheckCircle2}
        />
        <MetricCard
          label="Units Scheduled"
          value={formatNumber(data.workOrders.reduce((s, w) => s + w.targetQty, 0))}
          hint={`${formatNumber(data.workOrders.reduce((s, w) => s + w.completedQty, 0))} units completed`}
          tone="ochre"
          icon={Clock}
        />
      </div>

      <Panel title="Work Order Schedule" subtitle="Stages: Planned → Machining → Assembly → Testing → Completed">
        <DataTable
          rows={data.workOrders}
          columns={[
            { key: 'woNumber', label: 'WO #', render: (r) => <span className="font-mono text-xs text-teal-300">{r.woNumber}</span> },
            {
              key: 'productName',
              label: 'Product',
              render: (r) => (
                <div>
                  <div className="font-medium text-white">{r.productName}</div>
                  <div className="text-xs text-slate-400">{r.productSku} · {r.lineName}</div>
                </div>
              ),
            },
            {
              key: 'progress',
              label: 'Progress',
              render: (r) => {
                const pct = Math.round((r.completedQty / Math.max(1, r.targetQty)) * 100);
                return (
                  <div className="w-36">
                    <div className="mb-1 flex justify-between text-xs tabular-nums">
                      <span>{r.completedQty}/{r.targetQty}</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800">
                      <div className="h-1.5 rounded-full bg-teal-400" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              },
            },
            { key: 'stage', label: 'Stage' },
            { key: 'dueDate', label: 'Due Date', render: (r) => formatDate(r.dueDate) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'action',
              label: 'Actions',
              render: (r) =>
                r.stage === 'Completed' ? (
                  <span className="text-xs text-slate-500">Done</span>
                ) : (
                  <div className="flex items-center gap-1.5">
                    {canAdvance ? (
                      <Button variant="secondary" className="px-2.5 py-1 text-xs" onClick={() => handleAdvance(r)}>
                        <FastForward className="h-3.5 w-3.5" />
                        Next Stage
                      </Button>
                    ) : (
                      <span className="text-xs text-slate-500">Read-only</span>
                    )}
                    {canCreate && (
                      <Button
                        variant="secondary"
                        className="px-2 py-1 text-xs"
                        onClick={async () => {
                          try {
                            await actions.toggleWorkOrderHold(r._id);
                            toast(r.status === 'hold' ? `Resumed ${r.woNumber}` : `Paused ${r.woNumber}`, 'info');
                          } catch (err) {
                            toast(err.message, 'error');
                          }
                        }}
                      >
                        {r.status === 'hold' ? <PlayCircle className="h-3.5 w-3.5" /> : <PauseCircle className="h-3.5 w-3.5" />}
                      </Button>
                    )}
                  </div>
                ),
            },
          ]}
        />
      </Panel>

      <Modal open={open} title="Schedule Production Work Order" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Product SKU">
              <input required value={form.productSku} onChange={(e) => setForm({ ...form, productSku: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Target Quantity">
              <input type="number" min="1" required value={form.targetQty} onChange={(e) => setForm({ ...form, targetQty: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Field label="Product Name">
            <input required value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Production Line">
              <select value={form.lineName} onChange={(e) => setForm({ ...form, lineName: e.target.value })} className={inputClass}>
                <option value="Line P1 — CNC Machining">Line P1 — CNC Machining</option>
                <option value="Line P2 — Valve Assembly">Line P2 — Valve Assembly</option>
                <option value="Line P3 — Actuator Calibration">Line P3 — Actuator Calibration</option>
                <option value="Line P4 — Pressure Testing">Line P4 — Pressure Testing</option>
              </select>
            </Field>
            <Field label="Priority">
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className={inputClass}>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </Field>
          </div>
          <Field label="Due Date">
            <input type="date" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Schedule Work Order</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
