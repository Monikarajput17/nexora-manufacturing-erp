import { useState } from 'react';
import { ShieldCheck, Building2, UserPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useErpData } from '../context/ErpDataContext';
import { useToast } from '../components/ui/Toast';
import { ROLE_LABELS } from '../data/simulatedData';
import {
  Button,
  DataTable,
  Field,
  Modal,
  PageHeader,
  Panel,
  SimulatedTag,
  StatusBadge,
  inputClass,
} from '../components/ui/Primitives';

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

const INITIAL_USER_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'plant_manager',
  department: 'Manufacturing Operations',
  unit: 'Chakan Precision Unit 1, Pune',
};

export default function SettingsPage() {
  const { user, mode, can } = useAuth();
  const { data, actions } = useErpData();
  const notify = useToast();

  const isAdmin = can('admin');
  const sys = data.systemSettings;
  const users = data.users || [];

  const [registerOpen, setRegisterOpen] = useState(false);
  const [userForm, setUserForm] = useState(INITIAL_USER_FORM);
  const [busy, setBusy] = useState(false);

  const [orgModalOpen, setOrgModalOpen] = useState(false);
  const [orgForm, setOrgForm] = useState({ name: '', location: '', plants: [] });

  const openOrgEditor = () => {
    setOrgForm({
      name: sys?.company?.name || 'Nexora Industrial Works',
      location: sys?.company?.location || '',
      plants: (sys?.company?.plants || []).map((p) => ({ ...p })),
    });
    setOrgModalOpen(true);
  };

  const handleRegisterUser = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await actions.registerUser(userForm);
      notify(`Registered user ${userForm.name}`, 'success');
      setUserForm(INITIAL_USER_FORM);
      setRegisterOpen(false);
    } catch (err) {
      notify(err.message || 'Failed to register user', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRoleChange = async (targetUser, nextRole) => {
    try {
      await actions.updateUserRole(targetUser._id, nextRole);
      notify(`Updated ${targetUser.name} role to ${ROLE_LABELS[nextRole] || nextRole}`, 'success');
    } catch (err) {
      notify(err.message || 'Failed to update role', 'error');
    }
  };

  const handleToggleStatus = async (targetUser) => {
    const nextActive = targetUser.isActive === false;
    try {
      await actions.toggleUserStatus(targetUser._id, nextActive);
      notify(
        `${targetUser.name} ${nextActive ? 'activated' : 'deactivated'}`,
        'success',
      );
    } catch (err) {
      notify(err.message || 'Failed to update user status', 'error');
    }
  };

  const handleSaveOrg = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await actions.updateSystemSettings(orgForm);
      notify('Organization and plant unit configuration updated', 'success');
      setOrgModalOpen(false);
    } catch (err) {
      notify(err.message || 'Failed to update plant settings', 'error');
    } finally {
      setBusy(false);
    }
  };

  const updatePlantField = (idx, key, value) => {
    setOrgForm((prev) => ({
      ...prev,
      plants: prev.plants.map((p, i) => (i === idx ? { ...p, [key]: value } : p)),
    }));
  };

  const addPlantRow = () => {
    setOrgForm((prev) => ({
      ...prev,
      plants: [
        ...prev.plants,
        { code: `PUNE-UNIT-${prev.plants.length + 1}`, name: '', focus: '', status: 'active' },
      ],
    }));
  };

  const removePlantRow = (idx) => {
    setOrgForm((prev) => ({
      ...prev,
      plants: prev.plants.filter((_, i) => i !== idx),
    }));
  };

  const userColumns = [
    {
      key: 'name',
      label: 'User',
      render: (row) => (
        <div>
          <div className="font-medium text-white">{row.name}</div>
          <div className="text-xs text-slate-400">{row.department}</div>
        </div>
      ),
    },
    { key: 'email', label: 'Work Email' },
    { key: 'unit', label: 'Plant Unit' },
    {
      key: 'role',
      label: 'Role',
      render: (row) => {
        const isSelf = row._id === user?._id || row.email === user?.email;
        return (
          <select
            aria-label={`Role for ${row.name}`}
            value={row.role}
            disabled={isSelf}
            onChange={(e) => handleRoleChange(row, e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-teal-400 disabled:opacity-60"
          >
            {Object.entries(ROLE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        );
      },
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (row) => <StatusBadge status={row.isActive === false ? 'inactive' : 'active'} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => {
        const isSelf = row._id === user?._id || row.email === user?.email;
        const active = row.isActive !== false;
        return (
          <Button
            type="button"
            variant={active ? 'danger' : 'secondary'}
            disabled={isSelf}
            onClick={() => handleToggleStatus(row)}
            className="px-3 py-1 text-xs"
          >
            {active ? 'Deactivate' : 'Activate'}
          </Button>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System Administration & Governance"
        title="Settings & RBAC Diagnostics"
        subtitle="Company identity, plant units, user registration, role-based access control matrix, and simulated connector labels."
        actions={
          isAdmin ? (
            <>
              <Button type="button" variant="secondary" onClick={openOrgEditor}>
                <Pencil className="h-4 w-4" />
                Edit Plant Settings
              </Button>
              <Button type="button" onClick={() => setRegisterOpen(true)}>
                <UserPlus className="h-4 w-4" />
                Register User
              </Button>
            </>
          ) : null
        }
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
        title="User Registration & Access Management"
        subtitle="Manage team accounts, roles, and active access across Pune manufacturing units"
        action={mode !== 'api' ? <SimulatedTag label="Simulated Session Directory" /> : null}
      >
        {isAdmin ? (
          <DataTable
            columns={userColumns}
            rows={users}
            emptyText="No team accounts available."
          />
        ) : (
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs text-slate-400">
            Plant Director (Admin) role required to register users, update RBAC roles, or edit plant unit configuration.
          </div>
        )}
      </Panel>

      <Panel
        title="External Connectors & Integration Status"
        subtitle="Transparent status — no external bank, payroll, biometric, tax portal, or hardware APIs are included"
        action={<SimulatedTag label="No Live External Integrations" />}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sys?.simulatedConnectors?.map((c) => (
            <div key={c.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-white">{c.name}</span>
                <SimulatedTag label={c.status === 'not-implemented' ? 'Not Implemented' : 'Simulated'} />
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

      <Modal open={registerOpen} title="Register ERP User" onClose={() => setRegisterOpen(false)}>
        <form onSubmit={handleRegisterUser} className="space-y-4">
          {mode !== 'api' && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              Simulated Offline Preview: account will be added to your current browser session only.
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Full Name">
              <input
                type="text"
                required
                minLength={2}
                value={userForm.name}
                onChange={(e) => setUserForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Vikramaditya Joshi"
                className={inputClass}
              />
            </Field>
            <Field label="Work Email">
              <input
                type="email"
                required
                value={userForm.email}
                onChange={(e) => setUserForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="vikram@nexoraworks.example"
                className={inputClass}
              />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Temporary Password">
              <input
                type="password"
                required
                minLength={8}
                value={userForm.password}
                onChange={(e) => setUserForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="Minimum 8 characters"
                className={inputClass}
              />
            </Field>
            <Field label="Assigned Role">
              <select
                value={userForm.role}
                onChange={(e) => setUserForm((f) => ({ ...f, role: e.target.value }))}
                className={inputClass}
              >
                {Object.entries(ROLE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Department">
              <input
                type="text"
                required
                minLength={2}
                value={userForm.department}
                onChange={(e) => setUserForm((f) => ({ ...f, department: e.target.value }))}
                className={inputClass}
              />
            </Field>
            <Field label="Plant Unit">
              <input
                type="text"
                required
                minLength={2}
                value={userForm.unit}
                onChange={(e) => setUserForm((f) => ({ ...f, unit: e.target.value }))}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRegisterOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Create Account
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={orgModalOpen} title="Edit Organization & Plant Units" onClose={() => setOrgModalOpen(false)}>
        <form onSubmit={handleSaveOrg} className="space-y-4">
          <Field label="Organization Name">
            <input
              type="text"
              required
              minLength={2}
              value={orgForm.name}
              onChange={(e) => setOrgForm((f) => ({ ...f, name: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <Field label="Headquarters & Industrial Address">
            <input
              type="text"
              required
              minLength={2}
              value={orgForm.location}
              onChange={(e) => setOrgForm((f) => ({ ...f, location: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">Manufacturing Units</span>
              <Button type="button" variant="secondary" onClick={addPlantRow} className="px-2.5 py-1 text-xs">
                <Plus className="h-3.5 w-3.5" />
                Add Unit
              </Button>
            </div>
            <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
              {orgForm.plants.map((plant, idx) => (
                <div key={`${plant.code}-${idx}`} className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Unit Code"
                      value={plant.code}
                      onChange={(e) => updatePlantField(idx, 'code', e.target.value)}
                      className={inputClass}
                    />
                    <input
                      type="text"
                      required
                      placeholder="Unit Name"
                      value={plant.name}
                      onChange={(e) => updatePlantField(idx, 'name', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Manufacturing Focus"
                      value={plant.focus}
                      onChange={(e) => updatePlantField(idx, 'focus', e.target.value)}
                      className={inputClass}
                    />
                    <select
                      value={plant.status}
                      onChange={(e) => updatePlantField(idx, 'status', e.target.value)}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white"
                    >
                      <option value="active">active</option>
                      <option value="maintenance">maintenance</option>
                    </select>
                    {orgForm.plants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePlantRow(idx)}
                        aria-label={`Remove plant ${plant.name || idx + 1}`}
                        className="rounded-lg p-2 text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOrgModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Save Settings
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
