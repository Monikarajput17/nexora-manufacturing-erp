import Customer from '../models/Customer.js';
import Lead from '../models/Lead.js';
import SalesOrder from '../models/SalesOrder.js';
import Invoice from '../models/Invoice.js';
import Dispatch from '../models/Dispatch.js';
import Expense from '../models/Expense.js';
import Employee from '../models/Employee.js';
import LeaveRequest from '../models/LeaveRequest.js';

const daysOffset = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

export async function seedCommercialAndHr() {
  const customers = await Customer.insertMany([
    { code: 'CUS-201', name: 'VayuFlow Process Systems', city: 'Mumbai, MH', segment: 'OEM', accountOwner: 'Meera Chavan', creditLimit: 5000000, outstandingBalance: 1420000, ltv: 19400000, health: 'strong' },
    { code: 'CUS-202', name: 'Kalyani HydroTech Pvt. Ltd.', city: 'Pune, MH', segment: 'Industrial', accountOwner: 'Meera Chavan', creditLimit: 3500000, outstandingBalance: 860000, ltv: 12800000, health: 'strong' },
    { code: 'CUS-203', name: 'Narmada Automation & Controls', city: 'Vadodara, GJ', segment: 'OEM', accountOwner: 'Aarav Kulkarni', creditLimit: 4000000, outstandingBalance: 1180000, ltv: 11200000, health: 'watch' },
    { code: 'CUS-204', name: 'Tungabhadra Energy Equipment', city: 'Bengaluru, KA', segment: 'Industrial', accountOwner: 'Meera Chavan', creditLimit: 2500000, outstandingBalance: 340000, ltv: 6400000, health: 'strong' },
    { code: 'CUS-205', name: 'Godavari Heavy Engineering', city: 'Aurangabad, MH', segment: 'Distributor', accountOwner: 'Meera Chavan', creditLimit: 1800000, outstandingBalance: 0, ltv: 3100000, health: 'new' },
  ]);
  const cusByCode = Object.fromEntries(customers.map((c) => [c.code, c]));

  await Lead.insertMany([
    { leadNo: 'LD-501', companyName: 'Konkan Marine Hydraulics', contactPerson: 'Prakash Sawant', stage: 'Negotiation', estimatedValue: 2850000, probability: 75, ownerName: 'Meera Chavan' },
    { leadNo: 'LD-502', companyName: 'Satpura Petro-Valves Ltd.', contactPerson: 'Nandini Verma', stage: 'Proposal', estimatedValue: 4100000, probability: 55, ownerName: 'Meera Chavan' },
    { leadNo: 'LD-503', companyName: 'Cauvery Pneumatic Systems', contactPerson: 'Karthik Raman', stage: 'Qualified', estimatedValue: 1650000, probability: 40, ownerName: 'Aarav Kulkarni' },
  ]);

  await SalesOrder.insertMany([
    {
      soNumber: 'SO-8101',
      customer: cusByCode['CUS-201']._id,
      customerName: cusByCode['CUS-201'].name,
      lines: [{ productSku: 'NX-VLV-100', productName: 'Nexora Servo Control Valve NV-100', qty: 60, unitPrice: 18900 }],
      totalValue: 1134000,
      status: 'dispatched',
      deliveryDate: daysOffset(-1),
    },
    {
      soNumber: 'SO-8102',
      customer: cusByCode['CUS-202']._id,
      customerName: cusByCode['CUS-202'].name,
      lines: [{ productSku: 'NX-MNF-080', productName: '5-Port CNC Hydraulic Manifold HM-80', qty: 80, unitPrice: 12400 }],
      totalValue: 992000,
      status: 'in-production',
      deliveryDate: daysOffset(4),
    },
    {
      soNumber: 'SO-8103',
      customer: cusByCode['CUS-203']._id,
      customerName: cusByCode['CUS-203'].name,
      lines: [{ productSku: 'NX-ACT-240', productName: 'Rotary Pneumatic Actuator RA-240', qty: 75, unitPrice: 14500 }],
      totalValue: 1087500,
      status: 'confirmed',
      deliveryDate: daysOffset(7),
    },
    {
      soNumber: 'SO-8104',
      customer: cusByCode['CUS-204']._id,
      customerName: cusByCode['CUS-204'].name,
      lines: [{ productSku: 'NX-REG-050', productName: 'High-Pressure Flow Regulator FR-50', qty: 50, unitPrice: 8900 }],
      totalValue: 445000,
      status: 'quotation',
      deliveryDate: daysOffset(12),
    },
  ]);

  await Invoice.insertMany([
    { invoiceNumber: 'INV-2026-401', customer: cusByCode['CUS-201']._id, customerName: cusByCode['CUS-201'].name, soNumber: 'SO-8101', subtotal: 1203390, gstAmount: 216610, totalAmount: 1420000, status: 'partial', issuedAt: daysOffset(-10), dueDate: daysOffset(20) },
    { invoiceNumber: 'INV-2026-402', customer: cusByCode['CUS-202']._id, customerName: cusByCode['CUS-202'].name, soNumber: 'SO-8102', subtotal: 728814, gstAmount: 131186, totalAmount: 860000, status: 'sent', issuedAt: daysOffset(-5), dueDate: daysOffset(25) },
    { invoiceNumber: 'INV-2026-398', customer: cusByCode['CUS-203']._id, customerName: cusByCode['CUS-203'].name, soNumber: 'SO-8089', subtotal: 1000000, gstAmount: 180000, totalAmount: 1180000, status: 'overdue', issuedAt: daysOffset(-38), dueDate: daysOffset(-8) },
    { invoiceNumber: 'INV-2026-395', customer: cusByCode['CUS-204']._id, customerName: cusByCode['CUS-204'].name, soNumber: 'SO-8082', subtotal: 288136, gstAmount: 51864, totalAmount: 340000, status: 'paid', issuedAt: daysOffset(-22), dueDate: daysOffset(-2) },
  ]);

  await Dispatch.insertMany([
    { dispatchNumber: 'DSP-6101', soNumber: 'SO-8101', customerName: 'VayuFlow Process Systems', vehicleNo: 'MH-12-NX-4820', carrierName: 'Sahyadri Freight Logistics', destinationCity: 'Mumbai, MH', status: 'in-transit', simulatedEwayRef: 'SIM-EWB-904821', simulatedEwayStatus: 'active', eta: daysOffset(1) },
    { dispatchNumber: 'DSP-6102', soNumber: 'SO-8102', customerName: 'Kalyani HydroTech Pvt. Ltd.', vehicleNo: 'MH-14-NX-7712', carrierName: 'Pune Industrial Express', destinationCity: 'Pune, MH', status: 'loading', simulatedEwayRef: 'SIM-EWB-904839', simulatedEwayStatus: 'generated', eta: daysOffset(2) },
    { dispatchNumber: 'DSP-6103', soNumber: 'SO-8103', customerName: 'Narmada Automation & Controls', vehicleNo: 'Pending Assignment', carrierName: 'Western Corridor Cargo', destinationCity: 'Vadodara, GJ', status: 'planned', simulatedEwayRef: 'SIM-EWB-PENDING', simulatedEwayStatus: 'pending', eta: daysOffset(6) },
  ]);

  await Expense.insertMany([
    { voucherNo: 'EXP-901', category: 'Raw Material', description: 'SS-316L forged bar replenishment batch', amount: 372000, costCenter: 'Chakan Machining Unit', incurredAt: daysOffset(-14), recordedBy: 'Siddharth Patwardhan' },
    { voucherNo: 'EXP-902', category: 'Power & Fuel', description: 'MSEDCL industrial HT power billing — Pune units', amount: 248000, costCenter: 'Pune Plant Common', incurredAt: daysOffset(-9), recordedBy: 'Siddharth Patwardhan' },
    { voucherNo: 'EXP-903', category: 'Maintenance', description: '5-axis CNC spindle coolant pump overhaul', amount: 84500, costCenter: 'Chakan Machining Unit', incurredAt: daysOffset(-5), recordedBy: 'Sneha Deshmukh' },
    { voucherNo: 'EXP-904', category: 'Logistics', description: 'Western corridor outbound freight settlement', amount: 112000, costCenter: 'Dispatch & Logistics', incurredAt: daysOffset(-3), recordedBy: 'Siddharth Patwardhan' },
  ]);

  const employees = await Employee.insertMany([
    { empCode: 'NX-E101', fullName: 'Pranav Marathe', department: 'Production', designation: 'CNC Cell Lead', shift: 'Shift A', attendanceStatus: 'present', attendancePct: 97, monthlyCtc: 58000 },
    { empCode: 'NX-E102', fullName: 'Ananya Phadke', department: 'Quality', designation: 'Metrologist & QA Engineer', shift: 'General', attendanceStatus: 'present', attendancePct: 98, monthlyCtc: 62000 },
    { empCode: 'NX-E103', fullName: 'Omkar Jadhav', department: 'Assembly', designation: 'Pneumatic Assembly Technician', shift: 'Shift A', attendanceStatus: 'leave', attendancePct: 89, monthlyCtc: 41000 },
    { empCode: 'NX-E104', fullName: 'Shruti Kulkarni', department: 'Stores', designation: 'Inventory & GRN Coordinator', shift: 'General', attendanceStatus: 'present', attendancePct: 95, monthlyCtc: 46000 },
    { empCode: 'NX-E105', fullName: 'Milind Shinde', department: 'Maintenance', designation: 'Utility & Hydraulics Technician', shift: 'Shift B', attendanceStatus: 'present', attendancePct: 92, monthlyCtc: 44000 },
    { empCode: 'NX-E106', fullName: 'Vaishali Joshi', department: 'Finance', designation: 'Accounts Executive', shift: 'General', attendanceStatus: 'present', attendancePct: 96, monthlyCtc: 51000 },
  ]);
  const empByCode = Object.fromEntries(employees.map((e) => [e.empCode, e]));

  await LeaveRequest.insertMany([
    { requestNo: 'LV-201', employee: empByCode['NX-E103']._id, employeeName: empByCode['NX-E103'].fullName, department: empByCode['NX-E103'].department, leaveType: 'Sick', fromDate: daysOffset(-1), toDate: daysOffset(1), reason: 'Seasonal fever recovery', status: 'approved', reviewedBy: 'Nikhil Sawant' },
    { requestNo: 'LV-202', employee: empByCode['NX-E105']._id, employeeName: empByCode['NX-E105'].fullName, department: empByCode['NX-E105'].department, leaveType: 'Casual', fromDate: daysOffset(3), toDate: daysOffset(4), reason: 'Family function in Satara', status: 'pending', reviewedBy: '' },
    { requestNo: 'LV-203', employee: empByCode['NX-E101']._id, employeeName: empByCode['NX-E101'].fullName, department: empByCode['NX-E101'].department, leaveType: 'Earned', fromDate: daysOffset(10), toDate: daysOffset(13), reason: 'Planned annual break', status: 'pending', reviewedBy: '' },
  ]);

  return { customerCount: customers.length, employeeCount: employees.length };
}
