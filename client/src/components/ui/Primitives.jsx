import { clsx } from 'clsx';
import { FlaskConical, X } from 'lucide-react';

export function Panel({ title, subtitle, action, children, className }) {
  return (
    <section
      className={clsx(
        'rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-sm',
        className,
      )}
    >
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-base font-semibold text-slate-100">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function MetricCard({ label, value, hint, tone = 'teal', icon: Icon }) {
  const accent = {
    teal: 'text-teal-400 bg-teal-500/10 border-teal-500/20',
    ochre: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    sky: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    rose: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  }[tone];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</span>
        {Icon && (
          <span className={clsx('rounded-lg border p-1.5', accent)}>
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <div className="mt-2.5 text-2xl font-bold text-white tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-400">{hint}</div>}
    </div>
  );
}

const BADGE_STYLES = {
  optimal: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  passed: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  completed: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  received: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  delivered: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  paid: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  approved: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  preferred: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  strong: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  present: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  closed: 'bg-slate-700/60 text-slate-300 border-slate-600',
  active: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'in-transit': 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'in-production': 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'in-progress': 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  confirmed: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  running: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  low: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  loading: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  queued: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  partial: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  watch: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  leave: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  critical: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  flagged: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  overdue: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  absent: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  hold: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export function StatusBadge({ status }) {
  const key = String(status || 'pending').toLowerCase();
  const cls = BADGE_STYLES[key] || 'bg-slate-800 text-slate-300 border-slate-700';
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize',
        cls,
      )}
    >
      {status}
    </span>
  );
}

export function SimulatedTag({ label = 'Simulated Feature' }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
      <FlaskConical className="h-3 w-3" />
      {label}
    </span>
  );
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <div className="text-xs font-semibold uppercase tracking-widest text-teal-400">
            {eyebrow}
          </div>
        )}
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function DataTable({ columns, rows, emptyText = 'No records available.' }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800">
      <table className="min-w-full divide-y divide-slate-800 text-left text-sm">
        <thead className="bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className={clsx('px-4 py-3 font-medium', col.className)}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/80 bg-slate-900/40">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-500">
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row, idx) => (
              <tr key={row._id || row.id || idx} className="hover:bg-slate-800/40">
                {columns.map((col) => (
                  <td key={col.key} className={clsx('px-4 py-3 text-slate-200', col.className)}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Modal({ open, title, onClose, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <label className="block text-xs font-medium text-slate-300">
      <span className="mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  'w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-teal-400';

export function Button({ variant = 'primary', className, children, ...props }) {
  const styles =
    variant === 'primary'
      ? 'bg-teal-500 text-slate-950 hover:bg-teal-400 font-semibold'
      : variant === 'danger'
        ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40 hover:bg-rose-500/30'
        : 'border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-800';

  return (
    <button
      {...props}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-50',
        styles,
        className,
      )}
    >
      {children}
    </button>
  );
}
