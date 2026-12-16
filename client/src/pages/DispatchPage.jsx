import { useState } from 'react';
import { Plus, Truck, PackageCheck, Navigation } from 'lucide-react';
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
  SimulatedTag,
  StatusBadge,
  inputClass,
} from '../components/ui/Primitives';

export default function DispatchPage() {
  const { can } = useAuth();
  const { data, actions } = useErpData();
  const toast = useToast();

  const canCreate = can('admin', 'inventory_manager', 'sales_exec', 'plant_manager');
  const canAdvance = can('admin', 'inventory_manager', 'plant_manager');

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    soNumber: 'SO-8103',
    customerName: 'Narmada Automation & Controls',
    vehicleNo: 'MH-12-NX-5501',
    carrierName: 'Sahyadri Freight Logistics',
    destinationCity: 'Vadodara, GJ',
    eta: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await actions.createDispatch(form);
      toast('Dispatch scheduled with simulated e-Way reference', 'success');
      setOpen(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Outbound Logistics · Pune Origin"
        title="Dispatch & Fleet"
        subtitle="Manage shipments from Pune Chakan & Bhosari plants with simulated e-Way Bill tracking."
        actions={
          <>
            <SimulatedTag label="Simulated e-Way Bill Refs" />
            {canCreate && (
              <Button onClick={() => setOpen(true)}>
                <Plus className="h-4 w-4" />
                Schedule Dispatch
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Planned / Loading"
          value={formatNumber(data.dispatches.filter((d) => d.status === 'planned' || d.status === 'loading').length)}
          hint="Staged at Pune loading bays"
          tone="ochre"
          icon={Truck}
        />
        <MetricCard
          label="In Transit"
          value={formatNumber(data.dispatches.filter((d) => d.status === 'in-transit').length)}
          hint="Simulated e-Way Bills active"
          tone="sky"
          icon={Navigation}
        />
        <MetricCard
          label="Delivered"
          value={formatNumber(data.dispatches.filter((d) => d.status === 'delivered').length)}
          hint="Completed customer handoffs"
          tone="teal"
          icon={PackageCheck}
        />
      </div>

      <Panel title="Outbound Shipments">
        <DataTable
          rows={data.dispatches}
          columns={[
            {
              key: 'dispatchNumber',
              label: 'Dispatch / SO',
              render: (r) => (
                <div>
                  <div className="font-mono text-xs text-teal-300">{r.dispatchNumber}</div>
                  <div className="text-xs text-slate-400">{r.soNumber}</div>
                </div>
              ),
            },
            { key: 'customerName', label: 'Customer' },
            { key: 'destinationCity', label: 'Destination' },
            { key: 'vehicleNo', label: 'Vehicle', render: (r) => <div><div className="font-mono text-xs">{r.vehicleNo}</div><div className="text-xs text-slate-400">{r.carrierName}</div></div> },
            {
              key: 'simulatedEwayRef',
              label: 'Simulated e-Way Bill',
              render: (r) => (
                <div>
                  <div className="font-mono text-xs text-amber-300">{r.simulatedEwayRef}</div>
                  <div className="text-[11px] capitalize text-slate-400">{r.simulatedEwayStatus}</div>
                </div>
              ),
            },
            { key: 'eta', label: 'ETA', render: (r) => formatDate(r.eta) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'action',
              label: 'Progress',
              render: (r) =>
                r.status === 'delivered' ? (
                  <span className="text-xs text-slate-500">Delivered</span>
                ) : canAdvance ? (
                  <Button
                    variant="secondary"
                    className="px-2.5 py-1 text-xs"
                    onClick={async () => {
                      try {
                        await actions.advanceDispatch(r._id);
                        toast(`Advanced ${r.dispatchNumber}`, 'success');
                      } catch (err) {
                        toast(err.message, 'error');
                      }
                    }}
                  >
                    <Truck className="h-3.5 w-3.5" />
                    Advance
                  </Button>
                ) : (
                  <span className="text-xs text-slate-500">Read-only</span>
                ),
            },
          ]}
        />
      </Panel>

      <Modal open={open} title="Schedule Outbound Dispatch" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Sales Order #">
              <input required value={form.soNumber} onChange={(e) => setForm({ ...form, soNumber: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Destination City">
              <input required value={form.destinationCity} onChange={(e) => setForm({ ...form, destinationCity: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Field label="Customer Name">
            <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Vehicle Number">
              <input value={form.vehicleNo} onChange={(e) => setForm({ ...form, vehicleNo: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Carrier">
              <input value={form.carrierName} onChange={(e) => setForm({ ...form, carrierName: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Field label="Estimated Arrival">
            <input type="date" required value={form.eta} onChange={(e) => setForm({ ...form, eta: e.target.value })} className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Schedule Shipment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
