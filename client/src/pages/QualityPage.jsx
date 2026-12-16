import { useState } from 'react';
import { Plus, CheckCircle, ShieldCheck, AlertTriangle, ClipboardCheck } from 'lucide-react';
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

export default function QualityPage() {
  const { can } = useAuth();
  const { data, actions } = useErpData();
  const toast = useToast();
  const canQa = can('admin', 'qa_lead', 'plant_manager');

  const [inspOpen, setInspOpen] = useState(false);
  const [inspForm, setInspForm] = useState({
    woNumber: 'WO-7202',
    productName: '5-Port CNC Hydraulic Manifold HM-80',
    lotSize: 60,
    sampleChecked: 20,
    rejectedCount: 1,
    defectSummary: 'Minor surface scratch',
  });

  const [capaOpen, setCapaOpen] = useState(false);
  const [capaForm, setCapaForm] = useState({
    title: '',
    sourceRef: 'QC-9102',
    rootCause: '',
    ownerName: 'Kavita Bhosale',
    severity: 'medium',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  });

  const submitInspection = async (e) => {
    e.preventDefault();
    try {
      await actions.createInspection({
        ...inspForm,
        lotSize: Number(inspForm.lotSize),
        sampleChecked: Number(inspForm.sampleChecked),
        rejectedCount: Number(inspForm.rejectedCount),
      });
      toast('Inspection logged', 'success');
      setInspOpen(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const submitCapa = async (e) => {
    e.preventDefault();
    try {
      await actions.createCapa(capaForm);
      toast('CAPA action created', 'success');
      setCapaOpen(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Metrology & Compliance"
        title="Quality Control"
        subtitle="Batch inspection yield tracking, hydrostatic pressure gate checks, and CAPA resolution."
        actions={
          canQa && (
            <>
              <Button variant="secondary" onClick={() => setCapaOpen(true)}>
                <Plus className="h-4 w-4" />
                Open CAPA
              </Button>
              <Button onClick={() => setInspOpen(true)}>
                <Plus className="h-4 w-4" />
                Log Inspection
              </Button>
            </>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Avg First-Pass Yield"
          value={
            data.inspections.length
              ? `${(data.inspections.reduce((s, i) => s + i.yieldPct, 0) / data.inspections.length).toFixed(1)}%`
              : '100%'
          }
          hint={`${formatNumber(data.inspections.length)} inspections logged`}
          tone="teal"
          icon={ShieldCheck}
        />
        <MetricCard
          label="Flagged Lots (<95%)"
          value={formatNumber(data.inspections.filter((i) => i.status === 'flagged').length)}
          hint="Requires root-cause review"
          tone="ochre"
          icon={AlertTriangle}
        />
        <MetricCard
          label="Open CAPA Actions"
          value={formatNumber(data.capa.filter((c) => c.status !== 'closed').length)}
          hint={`${formatNumber(data.capa.filter((c) => c.status === 'closed').length)} closed`}
          tone="sky"
          icon={ClipboardCheck}
        />
      </div>

      <Panel title="Lot Inspection Log" subtitle="Yield below 95% automatically flags the lot for CAPA review">
        <DataTable
          rows={data.inspections}
          columns={[
            { key: 'inspectionNo', label: 'QC #', render: (r) => <span className="font-mono text-xs text-teal-300">{r.inspectionNo}</span> },
            { key: 'woNumber', label: 'WO #' },
            { key: 'productName', label: 'Product' },
            { key: 'sampleChecked', label: 'Sample', render: (r) => `${r.passedCount}/${r.sampleChecked} pass` },
            { key: 'yieldPct', label: 'Yield %', render: (r) => <span className="tabular-nums font-semibold">{r.yieldPct}%</span> },
            { key: 'defectSummary', label: 'Notes' },
            { key: 'status', label: 'Result', render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Panel>

      <Panel title="Corrective & Preventive Actions (CAPA)">
        <DataTable
          rows={data.capa}
          columns={[
            { key: 'capaNo', label: 'CAPA #', render: (r) => <span className="font-mono text-xs text-teal-300">{r.capaNo}</span> },
            {
              key: 'title',
              label: 'Issue & Root Cause',
              render: (r) => (
                <div>
                  <div className="font-medium text-white">{r.title}</div>
                  <div className="text-xs text-slate-400">Root cause: {r.rootCause}</div>
                </div>
              ),
            },
            { key: 'ownerName', label: 'Owner' },
            { key: 'dueDate', label: 'Target Date', render: (r) => formatDate(r.dueDate) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'action',
              label: 'Action',
              render: (r) =>
                r.status === 'closed' ? (
                  <span className="text-xs text-slate-500">Closed</span>
                ) : canQa ? (
                  <Button
                    variant="secondary"
                    className="px-2.5 py-1 text-xs"
                    onClick={async () => {
                      try {
                        await actions.updateCapaStatus(r._id, 'closed');
                        toast(`Closed ${r.capaNo}`, 'success');
                      } catch (err) {
                        toast(err.message, 'error');
                      }
                    }}
                  >
                    <CheckCircle className="h-3.5 w-3.5" />
                    Close CAPA
                  </Button>
                ) : (
                  <span className="text-xs text-slate-500">Read-only</span>
                ),
            },
          ]}
        />
      </Panel>

      <Modal open={inspOpen} title="Record Quality Inspection" onClose={() => setInspOpen(false)}>
        <form onSubmit={submitInspection} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Work Order #">
              <input required value={inspForm.woNumber} onChange={(e) => setInspForm({ ...inspForm, woNumber: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Lot Size">
              <input type="number" min="1" required value={inspForm.lotSize} onChange={(e) => setInspForm({ ...inspForm, lotSize: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Field label="Product Name">
            <input required value={inspForm.productName} onChange={(e) => setInspForm({ ...inspForm, productName: e.target.value })} className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Sample Checked">
              <input type="number" min="1" required value={inspForm.sampleChecked} onChange={(e) => setInspForm({ ...inspForm, sampleChecked: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Rejected Count">
              <input type="number" min="0" required value={inspForm.rejectedCount} onChange={(e) => setInspForm({ ...inspForm, rejectedCount: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Field label="Defect Observation">
            <input value={inspForm.defectSummary} onChange={(e) => setInspForm({ ...inspForm, defectSummary: e.target.value })} className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setInspOpen(false)}>Cancel</Button>
            <Button type="submit">Submit Inspection</Button>
          </div>
        </form>
      </Modal>

      <Modal open={capaOpen} title="Open CAPA Record" onClose={() => setCapaOpen(false)}>
        <form onSubmit={submitCapa} className="space-y-3">
          <Field label="Issue Title">
            <input required value={capaForm.title} onChange={(e) => setCapaForm({ ...capaForm, title: e.target.value })} className={inputClass} placeholder="Describe non-conformance" />
          </Field>
          <Field label="Root Cause">
            <input required value={capaForm.rootCause} onChange={(e) => setCapaForm({ ...capaForm, rootCause: e.target.value })} className={inputClass} placeholder="Identified or suspected cause" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Owner">
              <input required value={capaForm.ownerName} onChange={(e) => setCapaForm({ ...capaForm, ownerName: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Due Date">
              <input type="date" required value={capaForm.dueDate} onChange={(e) => setCapaForm({ ...capaForm, dueDate: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCapaOpen(false)}>Cancel</Button>
            <Button type="submit">Create CAPA</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
