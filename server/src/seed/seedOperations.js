import WorkOrder from '../models/WorkOrder.js';
import Bom from '../models/Bom.js';
import Inspection from '../models/Inspection.js';
import Capa from '../models/Capa.js';

const daysOffset = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

export async function seedOperations() {
  await WorkOrder.insertMany([
    {
      woNumber: 'WO-7201',
      productSku: 'NX-VLV-100',
      productName: 'Nexora Servo Control Valve NV-100',
      targetQty: 65,
      completedQty: 65,
      scrapCount: 1,
      stage: 'Completed',
      lineName: 'Line P2 — Valve Assembly',
      priority: 'high',
      status: 'completed',
      dueDate: daysOffset(-1),
    },
    {
      woNumber: 'WO-7202',
      productSku: 'NX-MNF-080',
      productName: '5-Port CNC Hydraulic Manifold HM-80',
      targetQty: 90,
      completedQty: 58,
      scrapCount: 2,
      stage: 'Machining',
      lineName: 'Line P1 — CNC Machining',
      priority: 'urgent',
      status: 'active',
      dueDate: daysOffset(2),
    },
    {
      woNumber: 'WO-7203',
      productSku: 'NX-ACT-240',
      productName: 'Rotary Pneumatic Actuator RA-240',
      targetQty: 80,
      completedQty: 44,
      scrapCount: 1,
      stage: 'Assembly',
      lineName: 'Line P3 — Actuator Calibration',
      priority: 'high',
      status: 'active',
      dueDate: daysOffset(4),
    },
    {
      woNumber: 'WO-7204',
      productSku: 'NX-REG-050',
      productName: 'High-Pressure Flow Regulator FR-50',
      targetQty: 120,
      completedQty: 100,
      scrapCount: 2,
      stage: 'Testing',
      lineName: 'Line P4 — Pressure Testing',
      priority: 'normal',
      status: 'active',
      dueDate: daysOffset(3),
    },
    {
      woNumber: 'WO-7205',
      productSku: 'NX-VLV-100',
      productName: 'Nexora Servo Control Valve NV-100',
      targetQty: 50,
      completedQty: 0,
      scrapCount: 0,
      stage: 'Planned',
      lineName: 'Line P2 — Valve Assembly',
      priority: 'normal',
      status: 'queued',
      dueDate: daysOffset(8),
    },
  ]);

  const bomList = [
    {
      productSku: 'NX-VLV-100',
      productName: 'Nexora Servo Control Valve NV-100',
      revision: 'Rev 2.4',
      laborProcessCost: 1650,
      components: [
        { materialSku: 'RM-SS316-01', materialName: 'SS-316L Forged Bar 50mm', category: 'Raw Material', qtyPerUnit: 8.5, unit: 'kg', unitCost: 310 },
        { materialSku: 'CM-SL-014', materialName: 'Viton High-Temp Rotary Seal Ring', category: 'Component', qtyPerUnit: 4, unit: 'pcs', unitCost: 145 },
        { materialSku: 'CM-BRG-7204', materialName: 'Angular Contact Spindle Bearing 7204', category: 'Component', qtyPerUnit: 2, unit: 'pcs', unitCost: 410 },
        { materialSku: 'CM-FST-M10', materialName: 'Socket Cap Screw M10x35 SS304', category: 'Fastener', qtyPerUnit: 8, unit: 'pcs', unitCost: 14 },
      ],
    },
    {
      productSku: 'NX-ACT-240',
      productName: 'Rotary Pneumatic Actuator RA-240',
      revision: 'Rev 1.8',
      laborProcessCost: 1280,
      components: [
        { materialSku: 'RM-ALU-02', materialName: '6061-T6 Extruded Aluminum Block', category: 'Raw Material', qtyPerUnit: 6, unit: 'kg', unitCost: 265 },
        { materialSku: 'CM-SL-014', materialName: 'Viton High-Temp Rotary Seal Ring', category: 'Component', qtyPerUnit: 6, unit: 'pcs', unitCost: 145 },
        { materialSku: 'CM-BRG-7204', materialName: 'Angular Contact Spindle Bearing 7204', category: 'Component', qtyPerUnit: 2, unit: 'pcs', unitCost: 410 },
      ],
    },
    {
      productSku: 'NX-MNF-080',
      productName: '5-Port CNC Hydraulic Manifold HM-80',
      revision: 'Rev 3.1',
      laborProcessCost: 1420,
      components: [
        { materialSku: 'RM-ALU-02', materialName: '6061-T6 Extruded Aluminum Block', category: 'Raw Material', qtyPerUnit: 11, unit: 'kg', unitCost: 265 },
        { materialSku: 'CM-FST-M10', materialName: 'Socket Cap Screw M10x35 SS304', category: 'Fastener', qtyPerUnit: 12, unit: 'pcs', unitCost: 14 },
        { materialSku: 'CM-CLN-09', materialName: 'Synthetic CNC Coolant Concentrate', category: 'Consumable', qtyPerUnit: 0.4, unit: 'ltr', unitCost: 290 },
      ],
    },
  ].map((b) => {
    const materialCost = b.components.reduce((acc, c) => acc + c.qtyPerUnit * c.unitCost, 0);
    return {
      ...b,
      totalUnitCost: Math.round(materialCost + b.laborProcessCost),
      active: true,
    };
  });
  await Bom.insertMany(bomList);

  await Inspection.insertMany([
    {
      inspectionNo: 'QC-9101',
      woNumber: 'WO-7201',
      productName: 'Nexora Servo Control Valve NV-100',
      lotSize: 65,
      sampleChecked: 65,
      passedCount: 64,
      rejectedCount: 1,
      yieldPct: 98.5,
      defectSummary: 'Seat leakage @ 180 bar (1 pc)',
      inspectorName: 'Kavita Bhosale',
      status: 'passed',
    },
    {
      inspectionNo: 'QC-9102',
      woNumber: 'WO-7202',
      productName: '5-Port CNC Hydraulic Manifold HM-80',
      lotSize: 58,
      sampleChecked: 30,
      passedCount: 27,
      rejectedCount: 3,
      yieldPct: 90.0,
      defectSummary: 'Port thread pitch burr on 3 housings',
      inspectorName: 'Kavita Bhosale',
      status: 'flagged',
    },
    {
      inspectionNo: 'QC-9103',
      woNumber: 'WO-7204',
      productName: 'High-Pressure Flow Regulator FR-50',
      lotSize: 100,
      sampleChecked: 50,
      passedCount: 49,
      rejectedCount: 1,
      yieldPct: 98.0,
      defectSummary: 'Anodize finish scratch (1 pc)',
      inspectorName: 'Kavita Bhosale',
      status: 'passed',
    },
  ]);

  await Capa.insertMany([
    {
      capaNo: 'CAPA-301',
      title: 'Thread tap wear causing manifold port burr on Line P1',
      sourceRef: 'QC-9102',
      rootCause: 'Coolant nozzle misalignment on CNC spindle #2',
      ownerName: 'Sneha Deshmukh',
      severity: 'high',
      status: 'in-progress',
      dueDate: daysOffset(4),
    },
    {
      capaNo: 'CAPA-302',
      title: 'Seal seating torque variance on RA-240 assembly jig',
      sourceRef: 'Internal Audit',
      rootCause: 'Pneumatic torque driver calibration drift (+6%)',
      ownerName: 'Kavita Bhosale',
      severity: 'medium',
      status: 'open',
      dueDate: daysOffset(7),
    },
    {
      capaNo: 'CAPA-298',
      title: 'Valve spring preload tolerance deviation',
      sourceRef: 'QC-9088',
      rootCause: 'Incoming wire coil batch hardness drift',
      ownerName: 'Kavita Bhosale',
      severity: 'low',
      status: 'closed',
      dueDate: daysOffset(-6),
    },
  ]);

  return { bomCount: bomList.length };
}
