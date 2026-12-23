import crypto from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { seedDatabase } from '../src/seed/seedData.js';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;

async function loginAs(role) {
  const res = await request(app).post('/api/auth/demo-login').send({ role });
  expect(res.status).toBe(200);
  return res.body.token;
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION || '7.0.24' },
  });
  await connectDatabase(mongod.getUri());
}, 120000);

beforeEach(async () => {
  await seedDatabase({ demoPassword: crypto.randomUUID() });
});

afterAll(async () => {
  await disconnectDatabase();
  if (mongod) await mongod.stop();
});

describe('Extended API Endpoints, Edge Cases & Error Handling', () => {
  it('handles 404 routes, malformed JSON, and invalid ObjectIds', async () => {
    const adminToken = await loginAs('admin');

    const notFound = await request(app)
      .get('/api/does-not-exist')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(notFound.status).toBe(404);
    expect(notFound.body.error.code).toBe('NOT_FOUND');

    const badJson = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{invalid-json');
    expect(badJson.status).toBe(400);
    expect(badJson.body.error.code).toBe('INVALID_JSON');

    const badId = await request(app)
      .post('/api/inventory/not-an-object-id/adjust')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ movementType: 'IN', qty: 5, refCode: 'TEST-1' });
    expect(badId.status).toBe(400);
    expect(badId.body.error.code).toBe('INVALID_IDENTIFIER');
  });

  it('supports auth /me, /demo-personas, and admin-only /register with duplicate check', async () => {
    const adminToken = await loginAs('admin');
    const viewerToken = await loginAs('viewer');

    const personas = await request(app).get('/api/auth/demo-personas');
    expect(personas.status).toBe(200);
    expect(personas.body.personas).toHaveLength(8);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(me.status).toBe(200);
    expect(me.body.user.role).toBe('admin');

    const forbiddenReg = await request(app)
      .post('/api/auth/register')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ name: 'X', email: 'x@nexoraworks.example', password: 'StrongPassword1!' });
    expect(forbiddenReg.status).toBe(403);

    const reg = await request(app)
      .post('/api/auth/register')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Kiran Deshpande',
        email: 'kiran.demo@nexoraworks.example',
        password: 'StrongPassword1!',
        role: 'qa_lead',
      });
    expect(reg.status).toBe(201);
    expect(reg.body.user.passwordHash).toBeUndefined();

    const dupReg = await request(app)
      .post('/api/auth/register')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Kiran Deshpande',
        email: 'kiran.demo@nexoraworks.example',
        password: 'StrongPassword1!',
      });
    expect(dupReg.status).toBe(409);
  });

  it('covers inventory filters, positive adjustments, movements ledger, and duplicate SKU conflict', async () => {
    const storeToken = await loginAs('inventory_manager');

    const filtered = await request(app)
      .get('/api/inventory?itemType=raw&warehouseCode=WH-CHK-01&search=SS')
      .set('Authorization', `Bearer ${storeToken}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.items.length).toBeGreaterThan(0);

    const item = filtered.body.items[0];
    const adj = await request(app)
      .post(`/api/inventory/${item._id}/adjust`)
      .set('Authorization', `Bearer ${storeToken}`)
      .send({ movementType: 'IN', qty: 25, refCode: 'ADJ-202', note: 'Stock receipt' });
    expect(adj.status).toBe(200);
    expect(adj.body.item.qty).toBe(item.qty + 25);

    const movs = await request(app)
      .get(`/api/inventory/${item._id}/movements`)
      .set('Authorization', `Bearer ${storeToken}`);
    expect(movs.status).toBe(200);
    expect(movs.body.movements.some((m) => m.refCode === 'ADJ-202')).toBe(true);

    const dupSku = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${storeToken}`)
      .send({
        sku: item.sku,
        name: 'Dup Item',
        category: 'Metal',
        itemType: 'raw',
        qty: 1,
        unit: 'kg',
        reorderLevel: 1,
        unitCost: 10,
        warehouseCode: 'WH-CHK-01',
      });
    expect(dupSku.status).toBe(409);
  });

  it('covers procurement vendors, PO creation, duplicate GRN rejection, and BOM update', async () => {
    const storeToken = await loginAs('inventory_manager');

    const vndList = await request(app)
      .get('/api/procurement/vendors')
      .set('Authorization', `Bearer ${storeToken}`);
    expect(vndList.status).toBe(200);

    const newVnd = await request(app)
      .post('/api/procurement/vendors')
      .set('Authorization', `Bearer ${storeToken}`)
      .send({
        code: 'VND-999',
        name: 'Sahyadri Valves Vendor',
        city: 'Pune, MH',
        category: 'Castings',
      });
    expect(newVnd.status).toBe(201);

    const invList = await request(app)
      .get('/api/inventory')
      .set('Authorization', `Bearer ${storeToken}`);
    const item = invList.body.items[0];

    const updItem = await request(app)
      .patch(`/api/inventory/${item._id}`)
      .set('Authorization', `Bearer ${storeToken}`)
      .send({ locationBin: 'Z-99', reorderLevel: 75 });
    expect(updItem.status).toBe(200);
    expect(updItem.body.item.locationBin).toBe('Z-99');

    const updVnd = await request(app)
      .patch(`/api/procurement/vendors/${newVnd.body.vendor._id}`)
      .set('Authorization', `Bearer ${storeToken}`)
      .send({ status: 'preferred' });
    expect(updVnd.status).toBe(200);
    expect(updVnd.body.vendor.status).toBe('preferred');

    const newPo = await request(app)
      .post('/api/procurement/orders')
      .set('Authorization', `Bearer ${storeToken}`)
      .send({
        vendorId: newVnd.body.vendor._id,
        eta: '2026-12-28',
        lines: [{ itemId: item._id, qty: 10, rate: 250 }],
      });
    expect(newPo.status).toBe(201);

    const poStatus = await request(app)
      .patch(`/api/procurement/orders/${newPo.body.order._id}/status`)
      .set('Authorization', `Bearer ${storeToken}`)
      .send({ status: 'approved' });
    expect(poStatus.status).toBe(200);
    expect(poStatus.body.order.status).toBe('approved');

    const cancelPo = await request(app)
      .post('/api/procurement/orders')
      .set('Authorization', `Bearer ${storeToken}`)
      .send({
        vendorId: newVnd.body.vendor._id,
        eta: '2026-12-29',
        lines: [{ itemId: item._id, qty: 5, rate: 250 }],
      });
    await request(app)
      .patch(`/api/procurement/orders/${cancelPo.body.order._id}/status`)
      .set('Authorization', `Bearer ${storeToken}`)
      .send({ status: 'cancelled' });
    const blockedGrn = await request(app)
      .post(`/api/procurement/orders/${cancelPo.body.order._id}/grn`)
      .set('Authorization', `Bearer ${storeToken}`);
    expect(blockedGrn.status).toBe(400);

    const firstGrn = await request(app)
      .post(`/api/procurement/orders/${newPo.body.order._id}/grn`)
      .set('Authorization', `Bearer ${storeToken}`);
    expect(firstGrn.status).toBe(200);

    const dupGrn = await request(app)
      .post(`/api/procurement/orders/${newPo.body.order._id}/grn`)
      .set('Authorization', `Bearer ${storeToken}`);
    expect(dupGrn.status).toBe(409);

    const boms = await request(app)
      .get('/api/bom')
      .set('Authorization', `Bearer ${storeToken}`);
    const bomId = boms.body.boms[0]._id;
    const updBom = await request(app)
      .put(`/api/bom/${bomId}`)
      .set('Authorization', `Bearer ${storeToken}`)
      .send({ revision: 'Rev 9.0', laborProcessCost: 2000 });
    expect(updBom.status).toBe(200);
    expect(updBom.body.bom.revision).toBe('Rev 9.0');
  });

  it('covers production work orders, stage advancement, hold/resume, and quality CAPA lifecycle', async () => {
    const plantToken = await loginAs('plant_manager');
    const qaToken = await loginAs('qa_lead');

    const woList = await request(app)
      .get('/api/production/work-orders')
      .set('Authorization', `Bearer ${plantToken}`);
    expect(woList.status).toBe(200);

    const woCreate = await request(app)
      .post('/api/production/work-orders')
      .set('Authorization', `Bearer ${plantToken}`)
      .send({
        productSku: 'NX-VLV-100',
        productName: 'Nexora Servo Control Valve NV-100',
        targetQty: 20,
        lineName: 'Line P1 — CNC Machining',
        dueDate: '2026-12-29',
      });
    expect(woCreate.status).toBe(201);
    const woId = woCreate.body.workOrder._id;

    const holdRes = await request(app)
      .patch(`/api/production/work-orders/${woId}/hold`)
      .set('Authorization', `Bearer ${plantToken}`);
    expect(holdRes.status).toBe(200);
    expect(holdRes.body.workOrder.status).toBe('hold');

    const matPlan = await request(app)
      .get(`/api/production/work-orders/${woId}/materials`)
      .set('Authorization', `Bearer ${plantToken}`);
    expect(matPlan.status).toBe(200);
    expect(matPlan.body.hasBom).toBe(true);
    expect(matPlan.body.shortages).toHaveLength(0);

    const invBefore = await request(app)
      .get('/api/inventory')
      .set('Authorization', `Bearer ${plantToken}`);
    const fgBefore = invBefore.body.items.find((i) => i.sku === 'NX-VLV-100');
    const rmBefore = invBefore.body.items.find((i) => i.sku === 'RM-SS316-01');

    let lastAdv;
    for (let i = 0; i < 4; i++) {
      lastAdv = await request(app)
        .post(`/api/production/work-orders/${woId}/advance`)
        .set('Authorization', `Bearer ${plantToken}`);
      expect(lastAdv.status).toBe(200);
    }
    expect(lastAdv.body.inventoryImpact.consumedCount).toBe(4);
    expect(lastAdv.body.inventoryImpact.finishedGoodsAdded).toBe(20);

    const invAfter = await request(app)
      .get('/api/inventory')
      .set('Authorization', `Bearer ${plantToken}`);
    const fgAfter = invAfter.body.items.find((i) => i.sku === 'NX-VLV-100');
    const rmAfter = invAfter.body.items.find((i) => i.sku === 'RM-SS316-01');
    expect(fgAfter.qty).toBe(fgBefore.qty + 20);
    expect(rmAfter.qty).toBe(rmBefore.qty - 170);

    const overAdv = await request(app)
      .post(`/api/production/work-orders/${woId}/advance`)
      .set('Authorization', `Bearer ${plantToken}`);
    expect(overAdv.status).toBe(400);

    const hugeWo = await request(app)
      .post('/api/production/work-orders')
      .set('Authorization', `Bearer ${plantToken}`)
      .send({
        productSku: 'NX-VLV-100',
        productName: 'Nexora Servo Control Valve NV-100',
        targetQty: 999,
        lineName: 'Line P2 — Valve Assembly',
        dueDate: '2026-12-30',
      });
    expect(hugeWo.status).toBe(201);
    let hugeAdv;
    for (let i = 0; i < 4; i++) {
      hugeAdv = await request(app)
        .post(`/api/production/work-orders/${hugeWo.body.workOrder._id}/advance`)
        .set('Authorization', `Bearer ${plantToken}`);
    }
    expect(hugeAdv.status).toBe(400);
    expect(hugeAdv.body.error.code).toBe('INSUFFICIENT_MATERIALS');

    const badInsp = await request(app)
      .post('/api/quality/inspections')
      .set('Authorization', `Bearer ${qaToken}`)
      .send({
        woNumber: 'WO-7201',
        productName: 'Valve',
        lotSize: 10,
        sampleChecked: 5,
        rejectedCount: 10,
      });
    expect(badInsp.status).toBe(400);

    const inspList = await request(app)
      .get('/api/quality/inspections')
      .set('Authorization', `Bearer ${qaToken}`);
    expect(inspList.status).toBe(200);

    const capaCreate = await request(app)
      .post('/api/quality/capa')
      .set('Authorization', `Bearer ${qaToken}`)
      .send({
        title: 'Fixture torque drift',
        ownerName: 'Kavita Bhosale',
        dueDate: '2026-12-30',
      });
    expect(capaCreate.status).toBe(201);

    const capaList = await request(app)
      .get('/api/quality/capa')
      .set('Authorization', `Bearer ${qaToken}`);
    expect(capaList.status).toBe(200);

    const capaClose = await request(app)
      .patch(`/api/quality/capa/${capaCreate.body.capa._id}/status`)
      .set('Authorization', `Bearer ${qaToken}`)
      .send({ status: 'closed' });
    expect(capaClose.status).toBe(200);
    expect(capaClose.body.capa.status).toBe('closed');
  });

  it('covers sales customers, leads, order status, dispatch flow, finance expenses, and HR workflows', async () => {
    const salesToken = await loginAs('sales_exec');
    const storeToken = await loginAs('inventory_manager');
    const finToken = await loginAs('finance_officer');
    const hrToken = await loginAs('hr_manager');

    const cust = await request(app)
      .post('/api/sales/customers')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({ code: 'CUS-900', name: 'Konkan Controls Pvt Ltd', city: 'Pune, MH' });
    expect(cust.status).toBe(201);

    const custUpd = await request(app)
      .patch(`/api/sales/customers/${cust.body.customer._id}`)
      .set('Authorization', `Bearer ${salesToken}`)
      .send({ health: 'strong', creditLimit: 3500000 });
    expect(custUpd.status).toBe(200);
    expect(custUpd.body.customer.creditLimit).toBe(3500000);

    const lead = await request(app)
      .post('/api/sales/leads')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({ companyName: 'Deccan Fluid Corp', contactPerson: 'R. Joshi', estimatedValue: 500000 });
    expect(lead.status).toBe(201);

    const leads = await request(app)
      .get('/api/sales/leads')
      .set('Authorization', `Bearer ${salesToken}`);
    expect(leads.status).toBe(200);

    const leadUpd = await request(app)
      .patch(`/api/sales/leads/${lead.body.lead._id}/stage`)
      .set('Authorization', `Bearer ${salesToken}`)
      .send({ stage: 'Proposal' });
    expect(leadUpd.status).toBe(200);

    const leadDel = await request(app)
      .delete(`/api/sales/leads/${lead.body.lead._id}`)
      .set('Authorization', `Bearer ${salesToken}`);
    expect(leadDel.status).toBe(200);

    const soList = await request(app)
      .get('/api/sales/orders')
      .set('Authorization', `Bearer ${salesToken}`);
    const soUpd = await request(app)
      .patch(`/api/sales/orders/${soList.body.orders[0]._id}/status`)
      .set('Authorization', `Bearer ${salesToken}`)
      .send({ status: 'in-production' });
    expect(soUpd.status).toBe(200);

    const dsp = await request(app)
      .post('/api/dispatch')
      .set('Authorization', `Bearer ${storeToken}`)
      .send({
        soNumber: 'SO-8103',
        customerName: 'Narmada Automation',
        vehicleNo: 'MH-12-NX-9999',
        destinationCity: 'Pune, MH',
        eta: '2026-12-27',
      });
    expect(dsp.status).toBe(201);

    const advDsp1 = await request(app)
      .post(`/api/dispatch/${dsp.body.dispatch._id}/advance`)
      .set('Authorization', `Bearer ${storeToken}`);
    const advDsp2 = await request(app)
      .post(`/api/dispatch/${dsp.body.dispatch._id}/advance`)
      .set('Authorization', `Bearer ${storeToken}`);
    expect(advDsp1.status).toBe(200);
    expect(advDsp2.body.dispatch.status).toBe('delivered');

    const exp = await request(app)
      .post('/api/finance/expenses')
      .set('Authorization', `Bearer ${finToken}`)
      .send({ category: 'Maintenance', description: 'Spindle alignment check', amount: 15000 });
    expect(exp.status).toBe(201);

    const expDel = await request(app)
      .delete(`/api/finance/expenses/${exp.body.expense._id}`)
      .set('Authorization', `Bearer ${finToken}`);
    expect(expDel.status).toBe(200);

    const finSummary = await request(app)
      .get('/api/finance/summary')
      .set('Authorization', `Bearer ${finToken}`);
    expect(finSummary.body.bankIntegration.connected).toBe(false);
    const openInv = finSummary.body.invoices.find((i) => i.status !== 'paid');
    const custListBefore = await request(app)
      .get('/api/sales/customers')
      .set('Authorization', `Bearer ${salesToken}`);
    const invCustBefore = custListBefore.body.customers.find((c) => c._id === openInv.customer);
    await request(app)
      .patch(`/api/finance/invoices/${openInv._id}/status`)
      .set('Authorization', `Bearer ${finToken}`)
      .send({ status: 'paid' });
    const custAfterPaid = await request(app)
      .get('/api/sales/customers')
      .set('Authorization', `Bearer ${salesToken}`);
    const invCustPaid = custAfterPaid.body.customers.find((c) => c._id === openInv.customer);
    expect(invCustPaid.outstandingBalance).toBe(Math.max(0, invCustBefore.outstandingBalance - openInv.totalAmount));
    await request(app)
      .patch(`/api/finance/invoices/${openInv._id}/status`)
      .set('Authorization', `Bearer ${finToken}`)
      .send({ status: 'sent' });
    const custAfterRevert = await request(app)
      .get('/api/sales/customers')
      .set('Authorization', `Bearer ${salesToken}`);
    const invCustReverted = custAfterRevert.body.customers.find((c) => c._id === openInv.customer);
    expect(invCustReverted.outstandingBalance).toBe(
      Math.max(0, invCustBefore.outstandingBalance - openInv.totalAmount) + openInv.totalAmount,
    );

    const emp = await request(app)
      .post('/api/hr/employees')
      .set('Authorization', `Bearer ${hrToken}`)
      .send({ fullName: 'Aarti Kulkarni', department: 'Production', designation: 'Operator', monthlyCtc: 38000 });
    expect(emp.status).toBe(201);

    const attUpd = await request(app)
      .patch(`/api/hr/employees/${emp.body.employee._id}`)
      .set('Authorization', `Bearer ${hrToken}`)
      .send({ attendanceStatus: 'leave' });
    expect(attUpd.status).toBe(200);
    expect(attUpd.body.employee.attendanceStatus).toBe('leave');

    const badLeave = await request(app)
      .post('/api/hr/leaves')
      .set('Authorization', `Bearer ${hrToken}`)
      .send({
        employeeId: emp.body.employee._id,
        leaveType: 'Casual',
        fromDate: '2026-12-25',
        toDate: '2026-12-20',
        reason: 'Invalid range',
      });
    expect(badLeave.status).toBe(400);

    const goodLeave = await request(app)
      .post('/api/hr/leaves')
      .set('Authorization', `Bearer ${hrToken}`)
      .send({
        employeeId: emp.body.employee._id,
        leaveType: 'Casual',
        fromDate: '2026-12-20',
        toDate: '2026-12-21',
        reason: 'Personal work',
      });
    expect(goodLeave.status).toBe(201);

    const dec = await request(app)
      .patch(`/api/hr/leaves/${goodLeave.body.leave._id}/decision`)
      .set('Authorization', `Bearer ${hrToken}`)
      .send({ status: 'approved' });
    expect(dec.status).toBe(200);
    expect(dec.body.leave.status).toBe('approved');
  });
});
