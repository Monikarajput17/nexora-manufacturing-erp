import { Download, FileJson, BarChart3, Boxes, Factory } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useErpData } from '../context/ErpDataContext';
import { useToast } from '../components/ui/Toast';
import { exportJsonFile, exportRowsToCsv, formatInr, formatNumber } from '../lib/format';
import { Button, MetricCard, PageHeader, Panel } from '../components/ui/Primitives';

export default function ReportsPage() {
  const { data } = useErpData();
  const toast = useToast();

  const warehouseChart = Object.entries(
    data.inventory.reduce((acc, item) => {
      acc[item.warehouseCode] = (acc[item.warehouseCode] || 0) + item.qty * item.unitCost;
      return acc;
    }, {}),
  ).map(([warehouse, valuation]) => ({ warehouse, valuation: Math.round(valuation) }));

  const exportInventoryCsv = () => {
    exportRowsToCsv(
      'nexora-inventory-valuation.csv',
      [
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: 'Item Name' },
        { key: 'warehouseCode', label: 'Warehouse' },
        { key: 'qty', label: 'Quantity' },
        { key: 'unit', label: 'Unit' },
        { key: 'unitCost', label: 'Unit Cost (INR)' },
        { key: 'totalValue', label: 'Total Valuation (INR)' },
      ],
      data.inventory,
    );
    toast('Downloaded nexora-inventory-valuation.csv', 'success');
  };

  const exportWorkOrdersCsv = () => {
    exportRowsToCsv(
      'nexora-work-orders.csv',
      [
        { key: 'woNumber', label: 'WO Number' },
        { key: 'productSku', label: 'Product SKU' },
        { key: 'productName', label: 'Product Name' },
        { key: 'lineName', label: 'Line' },
        { key: 'stage', label: 'Stage' },
        { key: 'completedQty', label: 'Completed Qty' },
        { key: 'targetQty', label: 'Target Qty' },
        { key: 'status', label: 'Status' },
      ],
      data.workOrders,
    );
    toast('Downloaded nexora-work-orders.csv', 'success');
  };

  const exportFullSnapshotJson = () => {
    exportJsonFile('nexora-erp-demo-snapshot.json', {
      company: 'Nexora Industrial Works (Pune, India)',
      exportedAt: new Date().toISOString(),
      syntheticNotice: 'All data is fictional demo data.',
      inventoryCount: data.inventory.length,
      workOrders: data.workOrders,
      boms: data.boms,
      purchaseOrders: data.purchaseOrders,
      salesOrders: data.salesOrders,
    });
    toast('Downloaded nexora-erp-demo-snapshot.json', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operational Analytics & Exports"
        title="Reports & Data Exports"
        subtitle="Generate CSV and JSON exports directly from live ERP state."
        actions={
          <>
            <Button variant="secondary" onClick={exportWorkOrdersCsv}>
              <Download className="h-4 w-4" />
              Work Orders CSV
            </Button>
            <Button variant="secondary" onClick={exportFullSnapshotJson}>
              <FileJson className="h-4 w-4" />
              Snapshot JSON
            </Button>
            <Button onClick={exportInventoryCsv}>
              <Download className="h-4 w-4" />
              Inventory CSV
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Total Stock Value"
          value={formatInr(data.inventory.reduce((s, i) => s + i.qty * i.unitCost, 0))}
          hint={`${formatNumber(data.inventory.length)} active SKUs`}
          tone="teal"
          icon={Boxes}
        />
        <MetricCard
          label="Work Orders Tracked"
          value={formatNumber(data.workOrders.length)}
          hint={`${formatNumber(data.boms.length)} active BOM structures`}
          tone="sky"
          icon={Factory}
        />
        <MetricCard
          label="Invoiced Revenue"
          value={formatInr(data.invoices.reduce((s, i) => s + i.totalAmount, 0))}
          hint="Synthetic demo billing total"
          tone="ochre"
          icon={BarChart3}
        />
      </div>

      <Panel title="Warehouse Stock Valuation (INR)" subtitle="Aggregated across Pune Chakan, Bhosari, Finished Goods & QA stores">
        <div className="h-72 w-full min-w-0">
          <ResponsiveContainer width="100%" height={288} minWidth={0}>
            <BarChart data={warehouseChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="warehouse" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem' }}
                formatter={(val) => formatInr(val)}
              />
              <Bar dataKey="valuation" name="Valuation" fill="#14b8a6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </div>
  );
}
