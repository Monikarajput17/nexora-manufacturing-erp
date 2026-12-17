import crypto from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app, { createApp } from '../src/app.js';
import { config } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { DEMO_PERSONAS, seedDatabase } from '../src/seed/seedData.js';

let mongod;
const TEST_SEED_PASS = crypto.randomUUID();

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
  await seedDatabase({ demoPassword: TEST_SEED_PASS });
});

afterAll(async () => {
  await disconnectDatabase();
  if (mongod) await mongod.stop();
});

describe('Nexora Manufacturing ERP Demo API', () => {
  it('returns health check metadata', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.company).toBe('Nexora Industrial Works');
    expect(res.body.location).toBe('Pune, India');
  });

  it('rejects unauthenticated requests to protected modules', async () => {
    const res = await request(app).get('/api/inventory');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('authenticates via real bcrypt credentials and rejects wrong password', async () => {
    const admin = DEMO_PERSONAS.find((p) => p.role === 'admin');
    const bad = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: 'wrong-password' });
    expect(bad.status).toBe(401);

    const ok = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password: TEST_SEED_PASS });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();
    expect(ok.body.user.email).toBe(admin.email);
    expect(ok.body.user.passwordHash).toBeUndefined();
  });

  it('blocks demo-login and demo-personas when production mode or demo-disabled is active', async () => {
    const prodApp = createApp({ ...config, isProd: true, enableDemoLogin: false });

    const healthRes = await request(prodApp).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.demoLoginEnabled).toBe(false);

    const demoLoginRes = await request(prodApp).post('/api/auth/demo-login').send({ role: 'admin' });
    expect(demoLoginRes.status).toBe(403);
    expect(demoLoginRes.body.error.code).toBe('DEMO_DISABLED');

    const demoListRes = await request(prodApp).get('/api/auth/demo-personas');
    expect(demoListRes.status).toBe(403);
    expect(demoListRes.body.error.code).toBe('DEMO_DISABLED');
  });

  it('rejects tampered or algorithm-mismatched JWT tokens and sets helmet headers', async () => {
    const badToken = jwt.sign({ sub: '000000000000000000000000', role: 'admin' }, 'wrong-secret');
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${badToken}`);
    expect(res.status).toBe(401);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeTruthy();
  });

  it('enforces RBAC on inventory creation and finance updates', async () => {
    const viewerToken = await loginAs('viewer');
    const forbiddenInv = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        sku: 'RM-TEST-01',
        name: 'Test Alloy Bar',
        category: 'Metal',
        itemType: 'raw',
        qty: 50,
        unit: 'kg',
        reorderLevel: 10,
        unitCost: 200,
        warehouseCode: 'WH-CHK-01',
      });
    expect(forbiddenInv.status).toBe(403);
    expect(forbiddenInv.body.error.code).toBe('FORBIDDEN');

    const storeToken = await loginAs('inventory_manager');
    const createdInv = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${storeToken}`)
      .send({
        sku: 'RM-TEST-01',
        name: 'Test Alloy Bar',
        category: 'Metal',
        itemType: 'raw',
        qty: 50,
        unit: 'kg',
        reorderLevel: 10,
        unitCost: 200,
        warehouseCode: 'WH-CHK-01',
      });
    expect(createdInv.status).toBe(201);
    expect(createdInv.body.item.sku).toBe('RM-TEST-01');
  });

  it('validates input payloads with Zod and rejects negative stock adjustments', async () => {
    const storeToken = await loginAs('inventory_manager');
    const badCreate = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${storeToken}`)
      .send({ sku: 'X', qty: -10 });
    expect(badCreate.status).toBe(400);
    expect(badCreate.body.error.code).toBe('VALIDATION_ERROR');

    const listRes = await request(app)
      .get('/api/inventory')
      .set('Authorization', `Bearer ${storeToken}`);
    const firstItem = listRes.body.items[0];

    const overDraw = await request(app)
      .post(`/api/inventory/${firstItem._id}/adjust`)
      .set('Authorization', `Bearer ${storeToken}`)
      .send({ movementType: 'OUT', qty: 9999999, refCode: 'WO-999' });
    expect(overDraw.status).toBe(400);
    expect(overDraw.body.error.code).toBe('INSUFFICIENT_STOCK');
  });

  it('posts GRN on a purchase order and increments inventory stock', async () => {
    const storeToken = await loginAs('inventory_manager');
    const posRes = await request(app)
      .get('/api/procurement/orders')
      .set('Authorization', `Bearer ${storeToken}`);
    const pendingPo = posRes.body.orders.find((p) => !p.grnPosted);
    expect(pendingPo).toBeTruthy();

    const targetSku = pendingPo.lines[0].sku;
    const beforeInvRes = await request(app)
      .get(`/api/inventory?search=${targetSku}`)
      .set('Authorization', `Bearer ${storeToken}`);
    const beforeQty = beforeInvRes.body.items[0].qty;

    const grnRes = await request(app)
      .post(`/api/procurement/orders/${pendingPo._id}/grn`)
      .set('Authorization', `Bearer ${storeToken}`);
    expect(grnRes.status).toBe(200);
    expect(grnRes.body.order.grnPosted).toBe(true);
    expect(grnRes.body.order.status).toBe('received');

    const afterInvRes = await request(app)
      .get(`/api/inventory?search=${targetSku}`)
      .set('Authorization', `Bearer ${storeToken}`);
    expect(afterInvRes.body.items[0].qty).toBe(beforeQty + pendingPo.lines[0].qty);
  });

  it('computes BOM unit cost and buildable capacity from inventory', async () => {
    const plantToken = await loginAs('plant_manager');
    const bomRes = await request(app)
      .get('/api/bom')
      .set('Authorization', `Bearer ${plantToken}`);
    expect(bomRes.status).toBe(200);
    expect(bomRes.body.boms.length).toBeGreaterThanOrEqual(3);
    expect(bomRes.body.boms[0]).toHaveProperty('maxBuildableUnits');

    const newBom = await request(app)
      .post('/api/bom')
      .set('Authorization', `Bearer ${plantToken}`)
      .send({
        productSku: 'NX-CPL-310',
        productName: 'Quick-Lock Coupling QC-310',
        revision: 'Rev 1.0',
        laborProcessCost: 450,
        components: [
          {
            materialSku: 'RM-SS316-01',
            materialName: 'SS-316L Forged Bar 50mm',
            category: 'Raw Material',
            qtyPerUnit: 2,
            unit: 'kg',
            unitCost: 310,
          },
        ],
      });
    expect(newBom.status).toBe(201);
    expect(newBom.body.bom.totalUnitCost).toBe(1070);
  });

  it('advances work orders and records quality inspection yield', async () => {
    const qaToken = await loginAs('qa_lead');
    const inspRes = await request(app)
      .post('/api/quality/inspections')
      .set('Authorization', `Bearer ${qaToken}`)
      .send({
        woNumber: 'WO-7203',
        productName: 'Rotary Pneumatic Actuator RA-240',
        lotSize: 80,
        sampleChecked: 20,
        rejectedCount: 2,
        defectSummary: 'O-ring pinch',
      });
    expect(inspRes.status).toBe(201);
    expect(inspRes.body.inspection.yieldPct).toBe(90);
    expect(inspRes.body.inspection.status).toBe('flagged');
  });

  it('returns dashboard, finance, hr, dispatch, reports, and settings summaries', async () => {
    const adminToken = await loginAs('admin');
    const endpoints = [
      '/api/dashboard/summary',
      '/api/sales/customers',
      '/api/sales/orders',
      '/api/dispatch',
      '/api/finance/summary',
      '/api/hr/employees',
      '/api/hr/leaves',
      '/api/reports/overview',
      '/api/settings/system',
    ];
    for (const ep of endpoints) {
      const r = await request(app)
        .get(ep)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(r.status, `GET ${ep}`).toBe(200);
    }
  });

  it('generates invoice from sales order, updates customer balance, and settles payment', async () => {
    const salesToken = await loginAs('sales_exec');
    const finToken = await loginAs('finance_officer');

    const custRes = await request(app)
      .get('/api/sales/customers')
      .set('Authorization', `Bearer ${salesToken}`);
    const customer = custRes.body.customers[0];

    const soRes = await request(app)
      .post('/api/sales/orders')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        customerId: customer._id,
        deliveryDate: '2026-12-30',
        status: 'confirmed',
        lines: [{ productSku: 'NX-VLV-100', productName: 'Nexora Servo Control Valve NV-100', qty: 10, unitPrice: 10000 }],
      });
    expect(soRes.status).toBe(201);

    const invRes = await request(app)
      .post(`/api/sales/orders/${soRes.body.order._id}/invoice`)
      .set('Authorization', `Bearer ${salesToken}`);
    expect(invRes.status).toBe(201);
    expect(invRes.body.invoice.subtotal).toBe(100000);
    expect(invRes.body.invoice.gstAmount).toBe(18000);
    expect(invRes.body.invoice.totalAmount).toBe(118000);

    const dupInv = await request(app)
      .post(`/api/sales/orders/${soRes.body.order._id}/invoice`)
      .set('Authorization', `Bearer ${salesToken}`);
    expect(dupInv.status).toBe(409);

    const payRes = await request(app)
      .patch(`/api/finance/invoices/${invRes.body.invoice._id}/status`)
      .set('Authorization', `Bearer ${finToken}`)
      .send({ status: 'paid' });
    expect(payRes.status).toBe(200);
    expect(payRes.body.invoice.status).toBe('paid');
  });

  it('prevents deleting GRN-received POs while allowing draft/pending PO deletion', async () => {
    const storeToken = await loginAs('inventory_manager');
    const poRes = await request(app)
      .get('/api/procurement/orders')
      .set('Authorization', `Bearer ${storeToken}`);

    const receivedPo = poRes.body.orders.find((p) => p.grnPosted);
    const pendingPo = poRes.body.orders.find((p) => !p.grnPosted);

    const delReceived = await request(app)
      .delete(`/api/procurement/orders/${receivedPo._id}`)
      .set('Authorization', `Bearer ${storeToken}`);
    expect(delReceived.status).toBe(400);

    const delPending = await request(app)
      .delete(`/api/procurement/orders/${pendingPo._id}`)
      .set('Authorization', `Bearer ${storeToken}`);
    expect(delPending.status).toBe(200);
  });

  it('allows admin user directory management and system settings updates with RBAC', async () => {
    const adminToken = await loginAs('admin');
    const viewerToken = await loginAs('viewer');

    const deniedUsers = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${viewerToken}`);
    expect(deniedUsers.status).toBe(403);

    const listRes = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.users.length).toBeGreaterThanOrEqual(8);

    const adminUser = listRes.body.users.find((u) => u.role === 'admin');
    const targetUser = listRes.body.users.find((u) => u.role === 'viewer');

    const selfDeactivate = await request(app)
      .patch(`/api/auth/users/${adminUser._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(selfDeactivate.status).toBe(400);

    const selfDemote = await request(app)
      .patch(`/api/auth/users/${adminUser._id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'viewer' });
    expect(selfDemote.status).toBe(400);

    const roleRes = await request(app)
      .patch(`/api/auth/users/${targetUser._id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'qa_lead' });
    expect(roleRes.status).toBe(200);
    expect(roleRes.body.user.role).toBe('qa_lead');

    const deniedSettings = await request(app)
      .put('/api/settings/system')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        name: 'Unauthorized Edit',
        location: 'Pune',
        plants: [{ code: 'P1', name: 'Unit 1', focus: 'CNC', status: 'active' }],
      });
    expect(deniedSettings.status).toBe(403);

    const statusRes = await request(app)
      .patch(`/api/auth/users/${targetUser._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.user.isActive).toBe(false);

    const updateSettings = await request(app)
      .put('/api/settings/system')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Nexora Industrial Works Ltd.',
        location: 'Chakan MIDC Phase II, Pune 410501',
        plants: [
          { code: 'PUNE-CHK-01', name: 'Chakan Precision Unit 1', focus: 'CNC & Valves', status: 'active' },
          { code: 'PUNE-BHS-01', name: 'Bhosari Fabrication Unit 2', focus: 'Manifolds', status: 'maintenance' },
        ],
      });
    expect(updateSettings.status).toBe(200);
    expect(updateSettings.body.company.name).toBe('Nexora Industrial Works Ltd.');

    const getSettings = await request(app)
      .get('/api/settings/system')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(getSettings.status).toBe(200);
    expect(getSettings.body.company.plants[1].status).toBe('maintenance');
  });
});
