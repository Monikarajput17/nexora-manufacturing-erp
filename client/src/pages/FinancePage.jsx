import { useState } from 'react';
import { Plus, CheckCircle2, IndianRupee, Receipt, Wallet, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useErpData } from '../context/ErpDataContext';
import { useToast } from '../components/ui/Toast';
import { formatDate, formatInr } from '../lib/format';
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

export default function FinancePage() {
  const { can } = useAuth();
  const { data, actions } = useErpData();
  const toast = useToast();
  const canFinance = can('admin', 'finance_officer');
  const canExpense = can('admin', 'finance_officer', 'plant_manager');

  const fin = data.financeSummary;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    category: 'Maintenance',
    description: '',
    amount: 25000,
    costCenter: 'Chakan Machining Unit',
  });

  if (!fin) return <div className="p-8 text-sm text-slate-400">Loading finance ledger...</div>;

  const submitExpense = async (e) => {
    e.preventDefault();
    try {
      await actions.createExpense({ ...form, amount: Number(form.amount) });
      toast('Expense voucher recorded', 'success');
      setForm({ category: 'Maintenance', description: '', amount: 25000, costCenter: 'Chakan Machining Unit' });
      setOpen(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Internal Ledger & Illustrative Tax Summary"
        title="Finance & Accounting"
        subtitle="Internal receivables, supplier PO payables, expense vouchers, and simulated GST snapshot. No external banking or GST portal API is connected."
        actions={
          canExpense && (
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Record Expense
            </Button>
          )
        }
      />

      {fin.bankIntegration && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <strong>Manual Internal Ledger Only:</strong> {fin.bankIntegration.note}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Open Receivables" value={formatInr(fin.totals.totalReceivable)} hint={`${fin.totals.overdueCount} overdue invoice(s)`} tone="teal" icon={IndianRupee} />
        <MetricCard label="Open PO Payables" value={formatInr(fin.totals.totalPayable)} hint="Pending supplier settlements" tone="ochre" icon={Wallet} />
        <MetricCard label="Recorded Expenses" value={formatInr(fin.totals.totalExpenses)} hint="Plant overheads & materials" tone="sky" icon={Receipt} />
      </div>

      <Panel
        title="Simulated GST Return Summary"
        subtitle={fin.simulatedGst.label}
        action={<SimulatedTag label="Simulated GST Calculation" />}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">Output GST (Invoices)</div>
            <div className="mt-1 text-xl font-bold text-white tabular-nums">{formatInr(fin.simulatedGst.outputGst)}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">Input Tax Credit (Est.)</div>
            <div className="mt-1 text-xl font-bold text-teal-300 tabular-nums">{formatInr(fin.simulatedGst.inputCreditGst)}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs text-slate-400">Net Simulated Payable</div>
            <div className="mt-1 text-xl font-bold text-amber-300 tabular-nums">{formatInr(fin.simulatedGst.netPayable)}</div>
          </div>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Customer Invoices">
          <DataTable
            rows={fin.invoices}
            columns={[
              { key: 'invoiceNumber', label: 'Invoice #', render: (r) => <span className="font-mono text-xs text-teal-300">{r.invoiceNumber}</span> },
              { key: 'customerName', label: 'Customer' },
              { key: 'totalAmount', label: 'Total (incl. GST)', render: (r) => formatInr(r.totalAmount) },
              { key: 'dueDate', label: 'Due', render: (r) => formatDate(r.dueDate) },
              {
                key: 'status',
                label: 'Status',
                render: (r) =>
                  canFinance ? (
                    <select
                      aria-label={`Invoice status for ${r.invoiceNumber}`}
                      value={r.status}
                      onChange={async (e) => {
                        try {
                          await actions.updateInvoiceStatus(r._id, e.target.value);
                          toast(`Updated ${r.invoiceNumber} to ${e.target.value}`, 'success');
                        } catch (err) {
                          toast(err.message, 'error');
                        }
                      }}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                    >
                      <option value="draft">draft</option>
                      <option value="sent">sent</option>
                      <option value="partial">partial</option>
                      <option value="paid">paid</option>
                      <option value="overdue">overdue</option>
                    </select>
                  ) : (
                    <StatusBadge status={r.status} />
                  ),
              },
              {
                key: 'action',
                label: 'Settle',
                render: (r) =>
                  r.status === 'paid' ? (
                    <span className="text-xs text-slate-500">Settled</span>
                  ) : canFinance ? (
                    <Button
                      variant="secondary"
                      className="px-2.5 py-1 text-xs"
                      onClick={async () => {
                        try {
                          await actions.markInvoicePaid(r._id);
                          toast(`Marked ${r.invoiceNumber} paid`, 'success');
                        } catch (err) {
                          toast(err.message, 'error');
                        }
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Paid
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-500">Finance only</span>
                  ),
              },
            ]}
          />
        </Panel>

        <Panel title="Operating Expense Vouchers">
          <DataTable
            rows={fin.expenses}
            columns={[
              { key: 'voucherNo', label: 'Voucher', render: (r) => <span className="font-mono text-xs text-teal-300">{r.voucherNo}</span> },
              { key: 'category', label: 'Category' },
              { key: 'description', label: 'Description' },
              { key: 'amount', label: 'Amount', render: (r) => formatInr(r.amount) },
              {
                key: 'action',
                label: 'Manage',
                render: (r) =>
                  canFinance ? (
                    <Button
                      variant="danger"
                      className="px-2 py-1 text-xs"
                      aria-label={`Delete ${r.voucherNo}`}
                      onClick={async () => {
                        try {
                          await actions.deleteExpense(r._id);
                          toast(`Deleted ${r.voucherNo}`, 'info');
                        } catch (err) {
                          toast(err.message, 'error');
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-500">—</span>
                  ),
              },
            ]}
          />
        </Panel>
      </div>

      <Modal open={open} title="Record Operating Expense" onClose={() => setOpen(false)}>
        <form onSubmit={submitExpense} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputClass}>
                <option value="Raw Material">Raw Material</option>
                <option value="Power & Fuel">Power & Fuel</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Logistics">Logistics</option>
                <option value="Consumables">Consumables</option>
                <option value="Overheads">Overheads</option>
              </select>
            </Field>
            <Field label="Amount (INR)">
              <input type="number" min="1" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Field label="Description">
            <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} placeholder="Calibration service or utility bill" />
          </Field>
          <Field label="Cost Center">
            <input required value={form.costCenter} onChange={(e) => setForm({ ...form, costCenter: e.target.value })} className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Expense</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
