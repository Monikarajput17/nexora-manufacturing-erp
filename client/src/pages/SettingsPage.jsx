import { ShieldCheck, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useErpData } from '../context/ErpDataContext';
import { ROLE_LABELS } from '../data/simulatedData';
import { PageHeader, Panel, SimulatedTag, StatusBadge } from '../components/ui/Primitives';

const RBAC_MATRIX = [
  { role: 'admin', modules: 'All 12 modules + User Registration + Finance Invoice Settlement' },
  { role: 'plant_manager', modules: 'Production, BOM, Inventory, Procurement, Quality, Dispatch, Leave Decisions' },
  { role: 'inventory_manager', modules: 'Inventory, Stock Adjustments, Procurement POs & GRN, BOM, Dispatch' },
  { role: 'qa_lead', modules: 'Quality Inspections, CAPA Lifecycle, Production Stage Advancement' },
  { role: 'finance_officer', modules: 'Finance Ledger, Invoice Settlement, Expense Vouchers' },
  { role: 'sales_exec', modules: 'Customers, CRM Leads, Sales Orders, Dispatch Scheduling' },
  { role: 'hr_manager', modules: 'Employee Roster, Leave Approvals, Simulated Payroll View' },
  { role: 'viewer', modules: 'Read-only access across ERP modules (mutating endpoints return 403 Forbidden)' },
];

export default function SettingsPage() {
  const { user, mode } = useAuth();
  const { data } = useErpData();
  const sys = data.systemSettings;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System Administration & Governance"
        title="Settings & RBAC Diagnostics"
        subtitle="Company identity, plant units, role-based access control matrix, and simulated connector labels."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Organization & Pune Units" subtitle="100% fictional company configuration">
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <Building2 className="mt-0.5 h-5 w-5 text-teal-400" />
              <div>
                <div className="font-semibold text-white">{sys?.company?.name}</div>
                <div className="text-xs text-slate-400">{sys?.company?.location}</div>
              </div>
            </div>
            {sys?.company?.plants?.map((p) => (
              <div key={p.code} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <div>
                  <div className="font-medium text-white">{p.name}</div>
                  <div className="text-xs text-slate-400">{p.code} · {p.focus}</div>
                </div>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Security & Active Session" subtitle="Verified runtime posture">
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <span className="text-slate-400">Signed-in User</span>
              <span className="font-medium text-white">{user?.name} ({ROLE_LABELS[user?.role] || user?.role})</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <span className="text-slate-400">Execution Mode</span>
              <span className="font-medium text-teal-300">
                {mode === 'api' ? 'Express + MongoDB REST API' : 'Simulated Offline Preview'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <span className="text-slate-400">Auth & Validation</span>
              <span className="flex items-center gap-1.5 font-medium text-slate-200">
                <ShieldCheck className="h-4 w-4 text-teal-400" />
                {sys?.security?.authMethod}
              </span>
            </div>
          </div>
        </Panel>
      </div>

      <Panel
        title="External Connectors"
        subtitle="Non-production demo integrations"
        action={<SimulatedTag label="All External Connectors Simulated" />}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {sys?.simulatedConnectors?.map((c) => (
            <div key={c.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-white">{c.name}</span>
                <SimulatedTag label="Simulated" />
              </div>
              <p className="mt-2 text-xs text-slate-400">{c.note}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Role-Based Authorization (RBAC) Matrix">
        <div className="divide-y divide-slate-800 rounded-xl border border-slate-800">
          {RBAC_MATRIX.map((r) => (
            <div key={r.role} className="flex flex-col justify-between gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center">
              <span className="font-mono text-xs font-semibold text-teal-300">{r.role}</span>
              <span className="text-xs text-slate-300">{r.modules}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
