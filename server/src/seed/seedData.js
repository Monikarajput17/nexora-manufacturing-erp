import crypto from 'node:crypto';
import User from '../models/User.js';
import SystemConfig from '../models/SystemConfig.js';
import InventoryItem from '../models/InventoryItem.js';
import StockMovement from '../models/StockMovement.js';
import Vendor from '../models/Vendor.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import WorkOrder from '../models/WorkOrder.js';
import Bom from '../models/Bom.js';
import Inspection from '../models/Inspection.js';
import Capa from '../models/Capa.js';
import Customer from '../models/Customer.js';
import Lead from '../models/Lead.js';
import SalesOrder from '../models/SalesOrder.js';
import Invoice from '../models/Invoice.js';
import Dispatch from '../models/Dispatch.js';
import Expense from '../models/Expense.js';
import Employee from '../models/Employee.js';
import LeaveRequest from '../models/LeaveRequest.js';

import { seedSupplyChain } from './seedSupplyChain.js';
import { seedOperations } from './seedOperations.js';
import { seedCommercialAndHr } from './seedCommercialHr.js';

export const DEMO_PERSONAS = [
  { name: 'Aarav Kulkarni', email: 'admin.demo@nexoraworks.example', role: 'admin', department: 'Executive Management', unit: 'Chakan Precision Unit 1, Pune' },
  { name: 'Sneha Deshmukh', email: 'plant.demo@nexoraworks.example', role: 'plant_manager', department: 'Manufacturing Operations', unit: 'Chakan Precision Unit 1, Pune' },
  { name: 'Rohan Gokhale', email: 'inventory.demo@nexoraworks.example', role: 'inventory_manager', department: 'Materials & Warehousing', unit: 'Bhosari Fabrication Unit 2, Pune' },
  { name: 'Kavita Bhosale', email: 'qa.demo@nexoraworks.example', role: 'qa_lead', department: 'Quality Assurance', unit: 'Chakan Precision Unit 1, Pune' },
  { name: 'Siddharth Patwardhan', email: 'finance.demo@nexoraworks.example', role: 'finance_officer', department: 'Finance & Compliance', unit: 'Pune Corporate Office' },
  { name: 'Meera Chavan', email: 'sales.demo@nexoraworks.example', role: 'sales_exec', department: 'Commercial & CRM', unit: 'Pune Corporate Office' },
  { name: 'Nikhil Sawant', email: 'hr.demo@nexoraworks.example', role: 'hr_manager', department: 'Human Resources', unit: 'Chakan Precision Unit 1, Pune' },
  { name: 'Tanvi Kulkarni', email: 'viewer.demo@nexoraworks.example', role: 'viewer', department: 'Operations Audit', unit: 'Bhosari Fabrication Unit 2, Pune' },
];

/**
 * Wipe and populate all collections with 100% synthetic data for
 * Nexora Industrial Works (Pune, India).
 * Passwords are never committed in source; supply `demoPassword` or
 * `DEMO_SEED_PASSWORD`, or let the seeder generate random per-user credentials.
 * @param {{ demoPassword?: string }} [options]
 */
export async function seedDatabase(options = {}) {
  const configuredPass = options.demoPassword || process.env.DEMO_SEED_PASSWORD || '';

  await Promise.all([
    User.deleteMany({}),
    SystemConfig.deleteMany({}),
    InventoryItem.deleteMany({}),
    StockMovement.deleteMany({}),
    Vendor.deleteMany({}),
    PurchaseOrder.deleteMany({}),
    WorkOrder.deleteMany({}),
    Bom.deleteMany({}),
    Inspection.deleteMany({}),
    Capa.deleteMany({}),
    Customer.deleteMany({}),
    Lead.deleteMany({}),
    SalesOrder.deleteMany({}),
    Invoice.deleteMany({}),
    Dispatch.deleteMany({}),
    Expense.deleteMany({}),
    Employee.deleteMany({}),
    LeaveRequest.deleteMany({}),
  ]);

  const createdUsers = [];
  for (const persona of DEMO_PERSONAS) {
    const user = new User({ ...persona, isActive: true });
    const secret = configuredPass || crypto.randomBytes(18).toString('base64url');
    await user.setPassword(secret);
    await user.save();
    createdUsers.push(user);
  }

  const supply = await seedSupplyChain();
  const ops = await seedOperations();
  const comm = await seedCommercialAndHr();

  return {
    users: createdUsers.length,
    inventory: supply.inventoryCount,
    vendors: supply.vendorCount,
    boms: ops.bomCount,
    customers: comm.customerCount,
    employees: comm.employeeCount,
  };
}
