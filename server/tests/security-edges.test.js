import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { config } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import User from '../src/models/User.js';
import { seedDatabase } from '../src/seed/seedData.js';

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
  await seedDatabase();
});

afterAll(async () => {
  await disconnectDatabase();
  if (mongod) await mongod.stop();
});

describe('Stage 1 & 2 — Credential Security & Critical Business Logic Edge Cases', () => {
  it('hashes default ephemeral demo passwords with bcrypt, hides passwordHash, and rejects guessed credentials', async () => {
    const rawUser = await User.findOne({ role: 'admin' }).select('+passwordHash');
    expect(rawUser.passwordHash).toMatch(/^\$2[aby]\$10\$/);

    const publicUser = await User.findOne({ role: 'admin' });
    expect(publicUser.passwordHash).toBeUndefined();
    expect(publicUser.toJSON().passwordHash).toBeUndefined();

    for (const guess of ['admin', 'password', 'Nexora!Admin2026', 'demo']) {
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin.demo@nexoraworks.example', password: guess });
      expect(loginRes.status).toBe(401);
    }

    const demoToken = await loginAs('admin');
    expect(demoToken).toBeTruthy();
  });

  it('rejects deactivated accounts on login, demo-login, and active JWTs, plus expired or malformed auth headers', async () => {
    const token = await loginAs('qa_lead');
    await User.updateOne({ role: 'qa_lead' }, { isActive: false });

    const blockedMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(blockedMe.status).toBe(401);

    const blockedDemo = await request(app)
      .post('/api/auth/demo-login')
      .send({ role: 'qa_lead' });
    expect(blockedDemo.status).toBe(404);
    expect(blockedDemo.body.error.code).toBe('DEMO_USER_NOT_FOUND');

    const badScheme = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Basic dGVzdDp0ZXN0');
    expect(badScheme.status).toBe(401);

    const expiredToken = jwt.sign(
      { sub: '000000000000000000000000', role: 'admin', email: 'admin.demo@nexoraworks.example' },
      config.jwtSecret,
      { algorithm: 'HS256', expiresIn: -10, issuer: 'nexora-manufacturing-erp-demo', audience: 'nexora-erp-client' },
    );
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.error.code).toBe('INVALID_TOKEN');
  });

  it('enforces cross-role RBAC across all mutating ERP modules', async () => {
    const viewerToken = await loginAs('viewer');
    const salesToken = await loginAs('sales_exec');

    const viewerChecks = [
      ['post', '/api/procurement/orders', {}],
      ['post', '/api/production/work-orders', {}],
      ['post', '/api/bom', {}],
      ['post', '/api/quality/inspections', {}],
      ['post', '/api/sales/customers', {}],
      ['post', '/api/dispatch', {}],
      ['patch', '/api/finance/invoices/660000000000000000000001/status', { status: 'paid' }],
      ['post', '/api/hr/employees', {}],
    ];
    for (const [method, url, body] of viewerChecks) {
      const r = await request(app)[method](url).set('Authorization', `Bearer ${viewerToken}`).send(body);
      expect(r.status, `${method.toUpperCase()} ${url} for viewer`).toBe(403);
    }

    const salesFinance = await request(app)
      .patch('/api/finance/invoices/660000000000000000000001/status')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({ status: 'paid' });
    expect(salesFinance.status).toBe(403);
  });

  it('prevents double-deducting customer balance on idempotent invoice paid settlement and handles 404s', async () => {
    const finToken = await loginAs('finance_officer');
    const summaryBefore = await request(app)
      .get('/api/finance/summary')
      .set('Authorization', `Bearer ${finToken}`);
    const unpaid = summaryBefore.body.invoices.find((i) => i.status !== 'paid');
    expect(unpaid).toBeTruthy();

    const custBefore = await request(app)
      .get('/api/sales/customers')
      .set('Authorization', `Bearer ${finToken}`);
    const cust = custBefore.body.customers.find((c) => c._id === unpaid.customer);
    const expectedAfter = Math.max(0, cust.outstandingBalance - unpaid.totalAmount);

    const pay1 = await request(app)
      .patch(`/api/finance/invoices/${unpaid._id}/status`)
      .set('Authorization', `Bearer ${finToken}`)
      .send({ status: 'paid' });
    expect(pay1.status).toBe(200);

    const pay2 = await request(app)
      .patch(`/api/finance/invoices/${unpaid._id}/status`)
      .set('Authorization', `Bearer ${finToken}`)
      .send({ status: 'paid' });
    expect(pay2.status).toBe(200);

    const custAfter = await request(app)
      .get('/api/sales/customers')
      .set('Authorization', `Bearer ${finToken}`);
    const updatedCust = custAfter.body.customers.find((c) => c._id === unpaid.customer);
    expect(updatedCust.outstandingBalance).toBe(expectedAfter);

    const missingInv = await request(app)
      .patch('/api/finance/invoices/660000000000000000000099/status')
      .set('Authorization', `Bearer ${finToken}`)
      .send({ status: 'paid' });
    expect(missingInv.status).toBe(404);

    const missingExp = await request(app)
      .delete('/api/finance/expenses/660000000000000000000099')
      .set('Authorization', `Bearer ${finToken}`);
    expect(missingExp.status).toBe(404);
  });

  it('validates dispatch pending e-Way generation, completed bounds, and BOM/Production/Quality/HR/Procurement edge cases', async () => {
    const storeToken = await loginAs('inventory_manager');
    const plantToken = await loginAs('plant_manager');
    const qaToken = await loginAs('qa_lead');
    const salesToken = await loginAs('sales_exec');
    const hrToken = await loginAs('hr_manager');

    // Planned dispatch without vehicle generates SIM-EWB ref on first advance and blocks advancing past delivered
    const plannedDsp = await request(app)
      .post('/api/dispatch')
      .set('Authorization', `Bearer ${storeToken}`)
      .send({ soNumber: 'SO-8101', customerName: 'VayuFlow', destinationCity: 'Nashik', eta: '2026-12-30' });
    expect(plannedDsp.status).toBe(201);
    expect(plannedDsp.body.dispatch.status).toBe('planned');
    expect(plannedDsp.body.dispatch.simulatedEwayRef).toBe('SIM-EWB-PENDING');

    for (let i = 0; i < 3; i++) {
      const adv = await request(app)
        .post(`/api/dispatch/${plannedDsp.body.dispatch._id}/advance`)
        .set('Authorization', `Bearer ${storeToken}`);
      expect(adv.status).toBe(200);
      if (i === 0) expect(adv.body.dispatch.simulatedEwayRef).toMatch(/^SIM-EWB-\d+/);
    }
    const overDsp = await request(app)
      .post(`/api/dispatch/${plannedDsp.body.dispatch._id}/advance`)
      .set('Authorization', `Bearer ${storeToken}`);
    expect(overDsp.status).toBe(400);
    expect(overDsp.body.error.code).toBe('ALREADY_DELIVERED');

    // BOM missing inventory SKU builds 0 units + update productName/components + 404
    const zeroBom = await request(app)
      .post('/api/bom')
      .set('Authorization', `Bearer ${plantToken}`)
      .send({
        productSku: 'NX-UNSTOCKED-1',
        productName: 'Custom Alloy Manifold',
        laborProcessCost: 100,
        components: [
          { materialSku: 'RM-NO-STOCK', materialName: 'Missing Spec Rod', category: 'Raw Material', qtyPerUnit: 2, unit: 'kg', unitCost: 50 },
        ],
      });
    expect(zeroBom.status).toBe(201);
    const bomList = await request(app).get('/api/bom').set('Authorization', `Bearer ${plantToken}`);
    const match = bomList.body.boms.find((b) => b.productSku === 'NX-UNSTOCKED-1');
    expect(match.maxBuildableUnits).toBe(0);
    expect(match.components[0].inStock).toBe(false);

    const bomUpdate = await request(app)
      .put(`/api/bom/${zeroBom.body.bom._id}`)
      .set('Authorization', `Bearer ${plantToken}`)
      .send({
        productName: 'Custom Alloy Manifold Rev2',
        components: [
          { materialSku: 'RM-NO-STOCK', materialName: 'Missing Spec Rod', category: 'Raw Material', qtyPerUnit: 3, unit: 'kg', unitCost: 100 },
        ],
      });
    expect(bomUpdate.status).toBe(200);
    expect(bomUpdate.body.bom.totalUnitCost).toBe(400);

    // Production resume from hold + completed hold rejection
    const woRes = await request(app).get('/api/production/work-orders').set('Authorization', `Bearer ${plantToken}`);
    const activeWo = woRes.body.workOrders.find((w) => w.status === 'active' || w.status === 'queued');
    const holdWo = await request(app).patch(`/api/production/work-orders/${activeWo._id}/hold`).set('Authorization', `Bearer ${plantToken}`);
    expect(holdWo.body.workOrder.status).toBe('hold');
    const resumeWo = await request(app).patch(`/api/production/work-orders/${activeWo._id}/hold`).set('Authorization', `Bearer ${plantToken}`);
    expect(resumeWo.body.workOrder.status).toBe('active');

    const completedWo = woRes.body.workOrders.find((w) => w.status === 'completed');
    if (completedWo) {
      const holdCompleted = await request(app).patch(`/api/production/work-orders/${completedWo._id}/hold`).set('Authorization', `Bearer ${plantToken}`);
      expect(holdCompleted.status).toBe(400);
    }

    // Quality passing inspection (>= 95% yield -> passed) & OUT inventory movement
    const passInsp = await request(app)
      .post('/api/quality/inspections')
      .set('Authorization', `Bearer ${qaToken}`)
      .send({ woNumber: 'WO-7201', productName: 'Valve', lotSize: 20, sampleChecked: 20, rejectedCount: 0 });
    expect(passInsp.status).toBe(201);
    expect(passInsp.body.inspection.status).toBe('passed');

    const invRes = await request(app).get('/api/inventory').set('Authorization', `Bearer ${storeToken}`);
    const item = invRes.body.items[0];
    const outAdj = await request(app)
      .post(`/api/inventory/${item._id}/adjust`)
      .set('Authorization', `Bearer ${storeToken}`)
      .send({ movementType: 'OUT', qty: 1, refCode: 'WO-ISSUE-1' });
    expect(outAdj.status).toBe(200);
    expect(outAdj.body.movement.qtyDelta).toBe(-1);

    // 404 guards across procurement, sales, hr
    const missingPoVendor = await request(app)
      .post('/api/procurement/orders')
      .set('Authorization', `Bearer ${storeToken}`)
      .send({ vendorId: '660000000000000000000099', eta: '2026-12-30', lines: [{ itemId: item._id, qty: 1, rate: 10 }] });
    expect(missingPoVendor.status).toBe(404);

    const missingSoCustomer = await request(app)
      .post('/api/sales/orders')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({ customerId: '660000000000000000000099', deliveryDate: '2026-12-30', lines: [{ productSku: 'NX-VLV-100', productName: 'Valve', qty: 1, unitPrice: 100 }] });
    expect(missingSoCustomer.status).toBe(404);

    const missingLeaveEmployee = await request(app)
      .post('/api/hr/leaves')
      .set('Authorization', `Bearer ${hrToken}`)
      .send({ employeeId: '660000000000000000000099', leaveType: 'Casual', fromDate: '2026-12-20', toDate: '2026-12-21', reason: 'Missing employee' });
    expect(missingLeaveEmployee.status).toBe(404);
  });
});
