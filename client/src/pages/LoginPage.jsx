import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, FlaskConical, ArrowRight, Server } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { checkApiHealth } from '../lib/api';
import { ROLE_LABELS, SIMULATED_PERSONAS } from '../data/simulatedData';
import { Button, Field, inputClass } from '../components/ui/Primitives';

export default function LoginPage() {
  const { loginWithCredentials, loginWithSafeDemo, enterSimulatedPreview } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('admin');
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    checkApiHealth().then(setHealth);
  }, []);

  const handleCredentialLogin = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await loginWithCredentials(email, password);
      navigate('/');
    } catch (err) {
      if (!health && err instanceof TypeError) {
        setError(
          'Backend API is offline. Use Safe Demo Login → Launch Preview below to evaluate in Simulated Offline Preview, or start the Express server locally.',
        );
      } else {
        setError(err.message || 'Sign in failed');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSafeDemoLogin = async () => {
    setError('');
    setBusy(true);
    try {
      if (health?.demoLoginEnabled) {
        await loginWithSafeDemo(selectedRole);
      } else {
        enterSimulatedPreview(selectedRole);
      }
      navigate('/');
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-slate-950 text-slate-100 lg:grid-cols-2">
      <div className="hidden flex-col justify-between border-r border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950/30 p-12 lg:flex">
        <div className="flex items-center gap-3">
          <img src="/nexora-mark.svg" alt="Nexora Industrial Works" className="h-11 w-11 rounded-xl" />
          <div>
            <div className="text-lg font-bold tracking-tight text-white">NEXORA MANUFACTURING ERP DEMO</div>
            <div className="text-xs text-teal-400">Nexora Industrial Works · Pune, India</div>
          </div>
        </div>

        <div className="max-w-lg space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
              DEMO ENVIRONMENT
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Buyer Evaluation Sandbox
            </span>
          </div>
          <h1 className="text-4xl font-bold leading-tight text-white">
            Precision fluid-control manufacturing, orchestrated end-to-end.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Explore <strong>Nexora Industrial Works</strong> (Chakan &amp; Bhosari units, Pune) —
            an independent evaluation demo covering servo valves, pneumatic actuators, and hydraulic
            manifolds across 12 interactive ERP modules using 100% synthetic data.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
              <div className="font-semibold text-teal-300">12 Functional ERP Modules</div>
              <div className="mt-1 text-slate-400">Dashboard, Inventory, Procurement, Production, BOM, QC, CRM, Dispatch, Finance, HR, Reports &amp; Settings</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
              <div className="font-semibold text-teal-300">8-Role RBAC &amp; Validation</div>
              <div className="mt-1 text-slate-400">JWT HS256, bcryptjs, Zod request validation, and clearly badged simulated features</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
              <div className="font-semibold text-teal-300">Live Workflows</div>
              <div className="mt-1 text-slate-400">PO → GRN stock update, BOM cost roll-up, SO → 18% GST Invoice → Settlement</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
              <div className="font-semibold text-amber-300">100% Fictional Sandbox</div>
              <div className="mt-1 text-slate-400">Synthetic Pune employees, vendors, customers, and simulated statutory outputs</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Server className="h-4 w-4 text-teal-400" />
          {health
            ? `Backend API Online (${health.environment} mode)`
            : 'Backend API offline — Safe Offline Simulated Preview available'}
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
              DEMO ENVIRONMENT
            </span>
            <span className="text-[11px] text-slate-400">Nexora Industrial Works · Pune</span>
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Sign in to Nexora ERP Demo</h2>
            <p className="mt-1 text-xs text-slate-400">
              Evaluate with Safe Demo Login below or authenticate using seeded credentials.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleCredentialLogin} className="space-y-4">
            <Field label="Work Email">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@nexoraworks.example"
                className={inputClass}
              />
            </Field>
            <Field label="Password">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className={inputClass}
              />
            </Field>
            <Button type="submit" disabled={busy} className="w-full">
              Sign in with Credentials
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="border-t border-slate-800 pt-5">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-amber-300">
              <FlaskConical className="h-4 w-4" />
              Safe Demo Login (Sandbox Only)
            </div>
            <p className="mb-3 text-xs text-slate-400">
              {health?.demoLoginEnabled
                ? 'Authenticates against the API using a seeded synthetic persona (no hardcoded client passwords).'
                : 'Backend API is not running locally; launches an explicit Simulated Offline Preview.'}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                aria-label="Select demo role"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className={inputClass}
              >
                {SIMULATED_PERSONAS.map((p) => (
                  <option key={p.role} value={p.role}>
                    {ROLE_LABELS[p.role]} — {p.name}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={handleSafeDemoLogin}
                className="shrink-0"
              >
                {health?.demoLoginEnabled ? 'Demo Sign In' : 'Launch Preview'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
