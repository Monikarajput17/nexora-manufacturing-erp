import { useState } from 'react';
import { Plus, FileText, Trash2, ArrowRight, Briefcase, Users, TrendingUp, Pencil } from 'lucide-react';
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

export default function SalesCrmPage() {
  const { can } = useAuth();
  const { data, actions } = useErpData();
  const toast = useToast();
  const canSales = can('admin', 'sales_exec', 'plant_manager');
  const canCrmManage = can('admin', 'sales_exec');
  const canInvoice = can('admin', 'sales_exec', 'finance_officer');

  const [custOpen, setCustOpen] = useState(false);
  const [custForm, setCustForm] = useState({
    code: '',
    name: '',
    city: 'Pune, MH',
    segment: 'Industrial',
    creditLimit: 2500000,
  });

  const [editCust, setEditCust] = useState(null);
  const [editCustForm, setEditCustForm] = useState({});

  const [soOpen, setSoOpen] = useState(false);
  const [soForm, setSoForm] = useState(() => ({
    customerId: '',
    productSku: 'NX-VLV-100',
    productName: 'Nexora Servo Control Valve NV-100',
    qty: 25,
    unitPrice: 18900,
    deliveryDate: futureIsoDate(10),
  }));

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
          <div className="flex flex-wrap gap-2">
            {canCrmManage && (
              <>
                <Button variant="secondary" onClick={() => setCustOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add Customer
                </Button>
                <Button variant="secondary" onClick={() => setLeadOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add Lead
                </Button>
              </>
            )}
            {canSales && (
              <Button onClick={openSo}>
                <Plus className="h-4 w-4" />
                New Sales Order
              </Button>
            )}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Sales Order Book"
          value={formatInr(data.salesOrders.reduce((s, o) => s + o.totalValue, 0))}
          hint={`${formatNumber(data.salesOrders.length)} active & completed orders`}
          tone="teal"
          icon={Briefcase}
        />
        <MetricCard
          label="Pipeline Prospects"
          value={formatInr(data.leads.reduce((s, l) => s + l.estimatedValue, 0))}
          hint={`${formatNumber(data.leads.length)} open B2B opportunities`}
          tone="sky"
          icon={TrendingUp}
        />
        <MetricCard
          label="Customer Accounts"
          value={formatNumber(data.customers.length)}
          hint="Fictional industrial & OEM buyers"
          tone="ochre"
          icon={Users}
        />
      </div>

      <Panel title="Sales Orders">
        <DataTable
          rows={data.salesOrders}
          columns={[
            { key: 'soNumber', label: 'SO #', render: (r) => <span className="font-mono text-xs text-teal-300">{r.soNumber}</span> },
            { key: 'customerName', label: 'Customer' },
            { key: 'lines', label: 'Items', render: (r) => r.lines.map((l) => `${l.productName} × ${l.qty}`).join(', ') },
            { key: 'totalValue', label: 'Order Value', render: (r) => <span className="tabular-nums">{formatInr(r.totalValue)}</span> },
            { key: 'deliveryDate', label: 'Delivery Due', render: (r) => formatDate(r.deliveryDate) },
            {
              key: 'status',
              label: 'Status',
              render: (r) =>
                canSales ? (
                  <select
                    aria-label={`Status for ${r.soNumber}`}
                    value={r.status}
                    onChange={async (e) => {
                      try {
                        await actions.updateSalesOrderStatus(r._id, e.target.value);
                        toast(`Updated ${r.soNumber} to ${e.target.value}`, 'success');
                      } catch (err) {
                        toast(err.message, 'error');
                      }
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                  >
                    <option value="quotation">quotation</option>
                    <option value="confirmed">confirmed</option>
                    <option value="in-production">in-production</option>
                    <option value="dispatched">dispatched</option>
                  </select>
                ) : (
                  <StatusBadge status={r.status} />
                ),
            },
            {
              key: 'action',
              label: 'Invoice',
              render: (r) => {
                const invoiced = data.invoices.some((inv) => inv.soNumber === r.soNumber);
                if (invoiced) return <span className="text-xs text-teal-400">Invoiced</span>;
                if (!canInvoice) return <span className="text-xs text-slate-500">Read-only</span>;
                return (
                  <Button
                    variant="secondary"
                    className="px-2.5 py-1 text-xs"
                    onClick={async () => {
                      try {
                        await actions.generateInvoiceFromOrder(r._id);
                        toast(`Generated invoice for ${r.soNumber}`, 'success');
                      } catch (err) {
                        toast(err.message, 'error');
                      }
                    }}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Generate Invoice
                  </Button>
                );
              },
            },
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
              {
                key: 'action',
                label: 'Edit',
                render: (r) =>
                  canCrmManage ? (
                    <Button
                      variant="secondary"
                      className="px-2 py-1 text-xs"
                      aria-label={`Edit ${r.name}`}
                      onClick={() => {
                        setEditCust(r);
                        setEditCustForm({
                          name: r.name,
                          city: r.city,
                          segment: r.segment,
                          creditLimit: r.creditLimit,
                          health: r.health,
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

        <Panel title="CRM Pipeline Leads">
          <DataTable
            rows={data.leads}
            columns={[
              { key: 'leadNo', label: 'Lead #', render: (r) => <span className="font-mono text-xs text-teal-300">{r.leadNo}</span> },
              { key: 'companyName', label: 'Prospect', render: (r) => <div><div className="font-medium text-white">{r.companyName}</div><div className="text-xs text-slate-400">{r.contactPerson}</div></div> },
              { key: 'stage', label: 'Stage' },
              { key: 'estimatedValue', label: 'Est. Value', render: (r) => formatInr(r.estimatedValue) },
              { key: 'probability', label: 'Win %', render: (r) => `${r.probability}%` },
              {
                key: 'action',
                label: 'Actions',
                render: (r) =>
                  canCrmManage ? (
                    <div className="flex items-center gap-1.5">
                      {r.stage !== 'Won' && (
                        <Button
                          variant="secondary"
                          className="px-2 py-1 text-xs"
                          aria-label={`Advance ${r.leadNo}`}
                          onClick={async () => {
                            const order = ['Discovery', 'Qualified', 'Proposal', 'Negotiation', 'Won'];
                            const next = order[Math.min(order.length - 1, order.indexOf(r.stage) + 1)];
                            try {
                              await actions.advanceLeadStage(r._id, next);
                              toast(`${r.leadNo} moved to ${next}`, 'success');
                            } catch (err) {
                              toast(err.message, 'error');
                            }
                          }}
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button
                        variant="danger"
                        className="px-2 py-1 text-xs"
                        aria-label={`Delete ${r.leadNo}`}
                        onClick={async () => {
                          try {
                            await actions.deleteLead(r._id);
                            toast(`Removed ${r.leadNo}`, 'info');
                          } catch (err) {
                            toast(err.message, 'error');
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">Read-only</span>
                  ),
              },
            ]}
          />
        </Panel>
      </div>

      <Modal open={Boolean(editCust)} title={`Edit Customer — ${editCust?.code || ''}`} onClose={() => setEditCust(null)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await actions.updateCustomer(editCust._id, {
                ...editCustForm,
                creditLimit: Number(editCustForm.creditLimit),
              });
              toast(`Updated customer ${editCustForm.name}`, 'success');
              setEditCust(null);
            } catch (err) {
              toast(err.message, 'error');
            }
          }}
          className="space-y-3"
        >
          <Field label="Company Name">
            <input required value={editCustForm.name || ''} onChange={(e) => setEditCustForm({ ...editCustForm, name: e.target.value })} className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="City">
              <input required value={editCustForm.city || ''} onChange={(e) => setEditCustForm({ ...editCustForm, city: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Segment">
              <select value={editCustForm.segment || 'Industrial'} onChange={(e) => setEditCustForm({ ...editCustForm, segment: e.target.value })} className={inputClass}>
                <option value="OEM">OEM</option>
                <option value="Industrial">Industrial</option>
                <option value="Distributor">Distributor</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Credit Limit (INR)">
              <input type="number" min="0" required value={editCustForm.creditLimit ?? 0} onChange={(e) => setEditCustForm({ ...editCustForm, creditLimit: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Health">
              <select value={editCustForm.health || 'strong'} onChange={(e) => setEditCustForm({ ...editCustForm, health: e.target.value })} className={inputClass}>
                <option value="strong">strong</option>
                <option value="watch">watch</option>
                <option value="new">new</option>
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditCust(null)}>Cancel</Button>
            <Button type="submit">Save Customer</Button>
          </div>
        </form>
      </Modal>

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

      <Modal open={custOpen} title="Add Fictional Customer" onClose={() => setCustOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await actions.createCustomer({
                ...custForm,
                creditLimit: Number(custForm.creditLimit),
              });
              toast(`Added customer ${custForm.name}`, 'success');
              setCustForm({ code: '', name: '', city: 'Pune, MH', segment: 'Industrial', creditLimit: 2500000 });
              setCustOpen(false);
            } catch (err) {
              toast(err.message, 'error');
            }
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Customer Code">
              <input required value={custForm.code} onChange={(e) => setCustForm({ ...custForm, code: e.target.value })} className={inputClass} placeholder="CUS-208" />
            </Field>
            <Field label="Segment">
              <select value={custForm.segment} onChange={(e) => setCustForm({ ...custForm, segment: e.target.value })} className={inputClass}>
                <option value="OEM">OEM</option>
                <option value="Industrial">Industrial</option>
                <option value="Distributor">Distributor</option>
              </select>
            </Field>
          </div>
          <Field label="Company Name">
            <input required value={custForm.name} onChange={(e) => setCustForm({ ...custForm, name: e.target.value })} className={inputClass} placeholder="Fictional buyer name" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="City">
              <input required value={custForm.city} onChange={(e) => setCustForm({ ...custForm, city: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Credit Limit (INR)">
              <input type="number" min="0" required value={custForm.creditLimit} onChange={(e) => setCustForm({ ...custForm, creditLimit: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCustOpen(false)}>Cancel</Button>
            <Button type="submit">Create Customer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
