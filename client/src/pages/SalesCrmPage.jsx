import { useState } from 'react';
import { Plus } from 'lucide-react';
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

export default function SalesCrmPage() {
  const { can } = useAuth();
  const { data, actions } = useErpData();
  const toast = useToast();
  const canSales = can('admin', 'sales_exec', 'plant_manager');

  const [soOpen, setSoOpen] = useState(false);
  const [soForm, setSoForm] = useState({
    customerId: '',
    productSku: 'NX-VLV-100',
    productName: 'Nexora Servo Control Valve NV-100',
    qty: 25,
    unitPrice: 18900,
    deliveryDate: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
  });

  const [leadOpen, setLeadOpen] = useState(false);
  const [leadForm, setLeadForm] = useState({
    companyName: '',
    contactPerson: '',
    estimatedValue: 1500000,
    probability: 45,
    stage: 'Qualified',
  });

  const openSo = () => {
    setSoForm((f) => ({ ...f, customerId: data.customers[0]?._id || '' }));
    setSoOpen(true);
  };

  const handleCreateSo = async (e) => {
    e.preventDefault();
    try {
      await actions.createSalesOrder({
        customerId: soForm.customerId,
        deliveryDate: soForm.deliveryDate,
        status: 'confirmed',
        lines: [
          {
            productSku: soForm.productSku,
            productName: soForm.productName,
            qty: Number(soForm.qty),
            unitPrice: Number(soForm.unitPrice),
          },
        ],
      });
      toast('Sales Order created', 'success');
      setSoOpen(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    try {
      await actions.createLead({
        ...leadForm,
        estimatedValue: Number(leadForm.estimatedValue),
        probability: Number(leadForm.probability),
      });
      toast('CRM lead added', 'success');
      setLeadOpen(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Commercial Pipeline"
        title="Sales & CRM"
        subtitle="Fictional B2B customers, sales pipeline leads, and confirmed manufacturing orders."
        actions={
          canSales && (
            <>
              <Button variant="secondary" onClick={() => setLeadOpen(true)}>
                <Plus className="h-4 w-4" />
                Add Lead
              </Button>
              <Button onClick={openSo}>
                <Plus className="h-4 w-4" />
                New Sales Order
              </Button>
            </>
          )
        }
      />

      <Panel title="Sales Orders">
        <DataTable
          rows={data.salesOrders}
          columns={[
            { key: 'soNumber', label: 'SO #', render: (r) => <span className="font-mono text-xs text-teal-300">{r.soNumber}</span> },
            { key: 'customerName', label: 'Customer' },
            { key: 'lines', label: 'Items', render: (r) => r.lines.map((l) => `${l.productName} × ${l.qty}`).join(', ') },
            { key: 'totalValue', label: 'Order Value', render: (r) => <span className="tabular-nums">{formatInr(r.totalValue)}</span> },
            { key: 'deliveryDate', label: 'Delivery Due', render: (r) => formatDate(r.deliveryDate) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Customer Accounts" subtitle="Synthetic industrial buyer accounts">
          <DataTable
            rows={data.customers}
            columns={[
              { key: 'name', label: 'Account', render: (r) => <div><div className="font-medium text-white">{r.name}</div><div className="text-xs text-slate-400">{r.city} · {r.segment}</div></div> },
              { key: 'ltv', label: 'LTV', render: (r) => formatInr(r.ltv) },
              { key: 'outstandingBalance', label: 'Open Balance', render: (r) => formatInr(r.outstandingBalance) },
              { key: 'health', label: 'Health', render: (r) => <StatusBadge status={r.health} /> },
            ]}
          />
        </Panel>

        <Panel title="CRM Pipeline Leads">
          <DataTable
            rows={data.leads}
            columns={[
              { key: 'leadNo', label: 'Lead #', render: (r) => <span className="font-mono text-xs text-teal-300">{r.leadNo}</span> },
              { key: 'companyName', label: 'Prospect', render: (r) => <div><div className="font-medium text-white">{r.companyName}</div><div className="text-xs text-slate-400">{r.contactPerson}</div></div> },
              { key: 'stage', label: 'Stage' },
              { key: 'estimatedValue', label: 'Est. Value', render: (r) => formatInr(r.estimatedValue) },
              { key: 'probability', label: 'Win %', render: (r) => `${r.probability}%` },
            ]}
          />
        </Panel>
      </div>

      <Modal open={soOpen} title="Create Sales Order" onClose={() => setSoOpen(false)}>
        <form onSubmit={handleCreateSo} className="space-y-3">
          <Field label="Customer">
            <select value={soForm.customerId} onChange={(e) => setSoForm({ ...soForm, customerId: e.target.value })} className={inputClass}>
              {data.customers.map((c) => (
                <option key={c._id} value={c._id}>{c.name} ({c.city})</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Product SKU">
              <input required value={soForm.productSku} onChange={(e) => setSoForm({ ...soForm, productSku: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Delivery Due Date">
              <input type="date" required value={soForm.deliveryDate} onChange={(e) => setSoForm({ ...soForm, deliveryDate: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Field label="Product Name">
            <input required value={soForm.productName} onChange={(e) => setSoForm({ ...soForm, productName: e.target.value })} className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity">
              <input type="number" min="1" required value={soForm.qty} onChange={(e) => setSoForm({ ...soForm, qty: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Unit Price (INR)">
              <input type="number" min="1" required value={soForm.unitPrice} onChange={(e) => setSoForm({ ...soForm, unitPrice: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setSoOpen(false)}>Cancel</Button>
            <Button type="submit">Confirm Sales Order</Button>
          </div>
        </form>
      </Modal>

      <Modal open={leadOpen} title="Add CRM Prospect Lead" onClose={() => setLeadOpen(false)}>
        <form onSubmit={handleCreateLead} className="space-y-3">
          <Field label="Company Name">
            <input required value={leadForm.companyName} onChange={(e) => setLeadForm({ ...leadForm, companyName: e.target.value })} className={inputClass} placeholder="Fictional Industrial Prospect" />
          </Field>
          <Field label="Primary Contact">
            <input required value={leadForm.contactPerson} onChange={(e) => setLeadForm({ ...leadForm, contactPerson: e.target.value })} className={inputClass} />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Stage">
              <select value={leadForm.stage} onChange={(e) => setLeadForm({ ...leadForm, stage: e.target.value })} className={inputClass}>
                <option value="Discovery">Discovery</option>
                <option value="Qualified">Qualified</option>
                <option value="Proposal">Proposal</option>
                <option value="Negotiation">Negotiation</option>
              </select>
            </Field>
            <Field label="Est. Value (INR)">
              <input type="number" min="1000" required value={leadForm.estimatedValue} onChange={(e) => setLeadForm({ ...leadForm, estimatedValue: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Win Prob %">
              <input type="number" min="0" max="100" required value={leadForm.probability} onChange={(e) => setLeadForm({ ...leadForm, probability: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setLeadOpen(false)}>Cancel</Button>
            <Button type="submit">Save Lead</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
