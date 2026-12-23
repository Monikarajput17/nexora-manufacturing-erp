import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Boxes, Factory, IndianRupee, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useErpData } from '../context/ErpDataContext';
import { formatInr, formatNumber } from '../lib/format';
import {
  MetricCard,
  PageHeader,
  Panel,
  SimulatedTag,
  StatusBadge,
} from '../components/ui/Primitives';

export default function DashboardPage() {
  const { data } = useErpData();
  const d = data.dashboard;

  if (!d) {
    return <div className="p-8 text-sm text-slate-400">Loading executive overview...</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nexora Industrial Works · Pune, India"
        title="Executive Dashboard"
        subtitle="Cross-plant financial, production, inventory, and quality snapshot."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Inventory Valuation"
          value={formatInr(d.kpis.inventoryValuation)}
          hint={`${d.kpis.lowStockCount} SKU(s) at or below reorder level`}
          tone="teal"
          icon={Boxes}
        />
        <MetricCard
          label="Active Work Orders"
          value={formatNumber(d.kpis.activeWorkOrderCount)}
          hint={`${d.kpis.pendingPoCount} open PO(s) inbound`}
          tone="sky"
          icon={Factory}
        />
        <MetricCard
          label="Receivables Open"
          value={formatInr(d.kpis.receivablesOutstanding)}
          hint={`Pipeline SOs: ${formatInr(d.kpis.salesOrderValue)}`}
          tone="ochre"
          icon={IndianRupee}
        />
        <MetricCard
          label="First-Pass Yield"
          value={`${d.kpis.avgFirstPassYield}%`}
          hint={`${d.kpis.openCapaCount} open CAPA · ${d.kpis.headcountPresent}/${d.kpis.headcountTotal} staff present`}
          tone="teal"
          icon={ShieldCheck}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel
          title="Revenue vs. Manufacturing Cost (INR)"
          subtitle="Synthetic 6-month Pune unit trend"
          action={<SimulatedTag label="Simulated Trend Series" />}
          className="lg:col-span-2"
        >
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height={256} minWidth={0}>
              <AreaChart data={d.monthlyRevenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={12}
                  tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                  formatter={(value) => formatInr(value)}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#14b8a6"
                  fill="#14b8a6"
                  fillOpacity={0.2}
                />
                <Area
                  type="monotone"
                  dataKey="cost"
                  name="Manufacturing Cost"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          title="Reorder Alerts"
          subtitle="Items at or below safety threshold"
        >
          {d.lowStockAlerts.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">
              All SKUs are above reorder levels.
            </div>
          ) : (
            <div className="space-y-3">
              {d.lowStockAlerts.map((item) => (
                <div
                  key={item.sku}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <div>
                      <div className="text-sm font-medium text-slate-100">{item.name}</div>
                      <div className="text-xs text-slate-400">
                        {item.sku} · {item.warehouseCode}
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-xs tabular-nums">
                    <div className="font-semibold text-amber-300">
                      {item.qty} {item.unit}
                    </div>
                    <div className="text-slate-500">Min {item.reorderLevel}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel
        title="Pune Plant Line Telemetry"
        subtitle="Static synthetic OEE & temperature display (no live PLC, MQTT, or OPC-UA hardware integration)"
        action={<SimulatedTag label="Simulated Shop-Floor Telemetry" />}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {d.simulatedTelemetry.lines.map((line) => (
            <div
              key={line.line}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-200">{line.line}</span>
                <StatusBadge status={line.status} />
              </div>
              <div className="mt-3 text-2xl font-bold text-teal-300 tabular-nums">
                {line.oeePct}% OEE
              </div>
              <div className="mt-1 text-xs text-slate-400">{line.activeMachine}</div>
              <div className="mt-2 text-[11px] text-slate-500">Spindle Temp: {line.tempC}°C</div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
