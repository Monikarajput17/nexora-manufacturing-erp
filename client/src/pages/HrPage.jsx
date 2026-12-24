import { useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useErpData } from '../context/ErpDataContext';
import { useToast } from '../components/ui/Toast';
import { formatDate, formatInr, futureIsoDate } from '../lib/format';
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

export default function HrPage() {
  const { can } = useAuth();
  const { data, actions } = useErpData();
  const toast = useToast();

  const canAddEmployee = can('admin', 'hr_manager');
  const canUpdateAttendance = can('admin', 'hr_manager', 'plant_manager');
  const canDecideLeave = can('admin', 'hr_manager', 'plant_manager');

  const [open, setOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState(() => ({
    employeeId: '',
    leaveType: 'Casual',
    fromDate: futureIsoDate(2),
    toDate: futureIsoDate(3),
    reason: '',
  }));
  const [form, setForm] = useState({
    fullName: '',
    department: 'Production',
    designation: 'CNC Machinist',
    shift: 'Shift A',
    monthlyCtc: 42000,
  });

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await actions.createEmployee({ ...form, monthlyCtc: Number(form.monthlyCtc) });
      toast(`Added ${form.fullName} to Pune roster`, 'success');
      setForm({ fullName: '', department: 'Production', designation: 'CNC Machinist', shift: 'Shift A', monthlyCtc: 42000 });
      setOpen(false);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People & Shifts · Pune Plants"
        title="Human Resources"
        subtitle="Fictional employee roster, shift attendance, leave approvals, and simulated payroll summary."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setLeaveForm((f) => ({ ...f, employeeId: data.employees[0]?._id || '' }));
                setLeaveOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Request Leave
            </Button>
            {canAddEmployee && (
              <Button onClick={() => setOpen(true)}>
                <Plus className="h-4 w-4" />
                Add Employee
              </Button>
            )}
          </div>
        }
      />

      {data.simulatedPayroll && (
        <Panel
          title="Estimated Monthly CTC Summary"
          subtitle={data.simulatedPayroll.label}
          action={<SimulatedTag label="Simulated Payroll Run" />}
        >
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="text-xs text-slate-400">Headcount</div>
              <div className="mt-1 text-xl font-bold text-white">{data.simulatedPayroll.headcount}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="text-xs text-slate-400">Gross Monthly CTC</div>
              <div className="mt-1 text-xl font-bold text-white tabular-nums">{formatInr(data.simulatedPayroll.grossMonthlyPayroll)}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="text-xs text-slate-400">Flat 12% Est. Deduction</div>
              <div className="mt-1 text-xl font-bold text-amber-300 tabular-nums">{formatInr(data.simulatedPayroll.estimatedDeductions)}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="text-xs text-slate-400">Illustrative Net Total</div>
              <div className="mt-1 text-xl font-bold text-teal-300 tabular-nums">{formatInr(data.simulatedPayroll.netDisbursal)}</div>
            </div>
          </div>
          {data.simulatedPayroll.note && (
            <p className="mt-3 text-[11px] text-amber-200/80">{data.simulatedPayroll.note}</p>
          )}
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Employee Roster" subtitle="Manual attendance status updates (no biometric device integration)">
          <DataTable
            rows={data.employees}
            columns={[
              { key: 'empCode', label: 'Code', render: (r) => <span className="font-mono text-xs text-teal-300">{r.empCode}</span> },
              { key: 'fullName', label: 'Employee', render: (r) => <div><div className="font-medium text-white">{r.fullName}</div><div className="text-xs text-slate-400">{r.designation}</div></div> },
              { key: 'department', label: 'Dept / Shift', render: (r) => `${r.department} · ${r.shift}` },
              { key: 'attendancePct', label: 'Attendance', render: (r) => `${r.attendancePct}%` },
              {
                key: 'attendanceStatus',
                label: 'Today',
                render: (r) =>
                  canUpdateAttendance ? (
                    <select
                      aria-label={`Attendance for ${r.fullName}`}
                      value={r.attendanceStatus}
                      onChange={async (e) => {
                        try {
                          await actions.updateEmployee(r._id, { attendanceStatus: e.target.value });
                          toast(`Updated attendance for ${r.fullName} to ${e.target.value}`, 'success');
                        } catch (err) {
                          toast(err.message, 'error');
                        }
                      }}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                    >
                      <option value="present">present</option>
                      <option value="leave">leave</option>
                      <option value="absent">absent</option>
                    </select>
                  ) : (
                    <StatusBadge status={r.attendanceStatus} />
                  ),
              },
            ]}
          />
        </Panel>

        <Panel title="Leave Requests">
          <DataTable
            rows={data.leaves}
            columns={[
              { key: 'requestNo', label: 'Req #', render: (r) => <span className="font-mono text-xs text-teal-300">{r.requestNo}</span> },
              { key: 'employeeName', label: 'Employee', render: (r) => <div><div className="font-medium text-white">{r.employeeName}</div><div className="text-xs text-slate-400">{r.leaveType} · {r.reason}</div></div> },
              { key: 'dates', label: 'Dates', render: (r) => `${formatDate(r.fromDate)} → ${formatDate(r.toDate)}` },
              { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
              {
                key: 'action',
                label: 'Decision',
                render: (r) =>
                  r.status !== 'pending' ? (
                    <span className="text-xs text-slate-500">{r.reviewedBy || 'Reviewed'}</span>
                  ) : canDecideLeave ? (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => actions.decideLeave(r._id, 'approved').then(() => toast('Leave approved', 'success'))}
                        className="rounded-lg border border-teal-500/40 bg-teal-500/15 p-1.5 text-teal-300 hover:bg-teal-500/25"
                        aria-label="Approve leave"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.decideLeave(r._id, 'rejected').then(() => toast('Leave rejected', 'info'))}
                        className="rounded-lg border border-rose-500/40 bg-rose-500/15 p-1.5 text-rose-300 hover:bg-rose-500/25"
                        aria-label="Reject leave"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">HR/Mgr only</span>
                  ),
              },
            ]}
          />
        </Panel>
      </div>

      <Modal open={open} title="Add Fictional Employee" onClose={() => setOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-3">
          <Field label="Full Name">
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputClass} placeholder="Fictional employee name" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Department">
              <input required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Designation">
              <input required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Shift">
              <select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} className={inputClass}>
                <option value="Shift A">Shift A</option>
                <option value="Shift B">Shift B</option>
                <option value="General">General</option>
              </select>
            </Field>
            <Field label="Monthly CTC (INR)">
              <input type="number" min="10000" required value={form.monthlyCtc} onChange={(e) => setForm({ ...form, monthlyCtc: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Add to Roster</Button>
          </div>
        </form>
      </Modal>

      <Modal open={leaveOpen} title="Submit Leave Request" onClose={() => setLeaveOpen(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await actions.submitLeaveRequest(leaveForm);
              toast('Leave request submitted', 'success');
              setLeaveForm((f) => ({ ...f, reason: '' }));
              setLeaveOpen(false);
            } catch (err) {
              toast(err.message, 'error');
            }
          }}
          className="space-y-3"
        >
          <Field label="Employee">
            <select value={leaveForm.employeeId} onChange={(e) => setLeaveForm({ ...leaveForm, employeeId: e.target.value })} className={inputClass}>
              {data.employees.map((emp) => (
                <option key={emp._id} value={emp._id}>{emp.fullName} ({emp.department})</option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Type">
              <select value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })} className={inputClass}>
                <option value="Casual">Casual</option>
                <option value="Sick">Sick</option>
                <option value="Earned">Earned</option>
              </select>
            </Field>
            <Field label="From">
              <input type="date" required value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} className={inputClass} />
            </Field>
            <Field label="To">
              <input type="date" required value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Field label="Reason">
            <input required value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} className={inputClass} placeholder="Reason for leave" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setLeaveOpen(false)}>Cancel</Button>
            <Button type="submit">Submit Request</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
