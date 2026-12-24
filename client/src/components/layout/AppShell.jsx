import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Boxes,
  ShoppingBag,
  Factory,
  Layers,
  ShieldCheck,
  Briefcase,
  Truck,
  Landmark,
  Users,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  FlaskConical,
  Database,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../data/simulatedData';

export const NAV_GROUPS = [
  {
    heading: 'Overview',
    items: [{ to: '/', label: 'Executive Dashboard', icon: LayoutDashboard }],
  },
  {
    heading: 'Manufacturing & Supply',
    items: [
      { to: '/inventory', label: 'Inventory', icon: Boxes },
      { to: '/procurement', label: 'Procurement', icon: ShoppingBag },
      { to: '/production', label: 'Production Planning', icon: Factory },
      { to: '/bom', label: 'Bill of Materials', icon: Layers },
      { to: '/quality', label: 'Quality Control', icon: ShieldCheck },
    ],
  },
  {
    heading: 'Commercial & Logistics',
    items: [
      { to: '/sales', label: 'Sales & CRM', icon: Briefcase },
      { to: '/dispatch', label: 'Dispatch', icon: Truck },
    ],
  },
  {
    heading: 'Finance, People & Admin',
    items: [
      { to: '/finance', label: 'Finance', icon: Landmark },
      { to: '/hr', label: 'HR', icon: Users },
      { to: '/reports', label: 'Reports', icon: BarChart3 },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function AppShell() {
  const { user, mode, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-slate-950 p-4">
      <div>
        <div className="mb-6 flex items-center gap-3 px-2">
          <img src="/nexora-mark.svg" alt="Nexora mark" className="h-9 w-9 rounded-lg" />
          <div>
            <div className="text-sm font-bold tracking-tight text-white">NEXORA ERP</div>
            <div className="text-[11px] text-teal-400">Nexora Industrial Works</div>
          </div>
        </div>

        <nav className="space-y-5" aria-label="Primary ERP navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              <div className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {group.heading}
              </div>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition ${
                        isActive
                          ? 'bg-teal-500/15 font-semibold text-teal-300'
                          : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                      }`
                    }
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs">
        <div className="font-semibold text-slate-200">{user?.name}</div>
        <div className="mt-0.5 text-teal-400">{ROLE_LABELS[user?.role] || user?.role}</div>
        <div className="mt-0.5 text-slate-500">{user?.unit}</div>
        <button
          type="button"
          onClick={logout}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      <aside className="hidden w-64 shrink-0 border-r border-slate-800 lg:block">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="h-full w-72 overflow-y-auto border-r border-slate-800 bg-slate-950">{navContent}</div>
          <button
            type="button"
            className="flex-1 bg-slate-950/70"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/90 px-4 py-3 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="rounded-lg border border-slate-800 p-2 text-slate-300 lg:hidden"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                DEMO ENVIRONMENT
              </span>
              <span className="font-semibold text-slate-200">NEXORA MANUFACTURING ERP DEMO</span>
              <span className="hidden text-slate-600 sm:inline">•</span>
              <span className="hidden sm:inline">Nexora Industrial Works · Pune, India (Synthetic Data)</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mode === 'simulated' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
                <FlaskConical className="h-3.5 w-3.5" />
                Simulated Offline Preview
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/40 bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-300">
                <Database className="h-3.5 w-3.5" />
                Live Express + MongoDB API
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>

        <footer className="border-t border-slate-800/80 bg-slate-950/60 px-4 py-2.5 text-[11px] text-slate-500 lg:px-6">
          Nexora Manufacturing ERP — Self-hosted Express + MongoDB app with synthetic demo dataset. No external banking, statutory payroll, biometric, GST portal, e-Way Bill, or live PLC hardware integrations are included (those views are clearly labeled Simulated / Not Implemented).
        </footer>
      </div>
    </div>
  );
}
