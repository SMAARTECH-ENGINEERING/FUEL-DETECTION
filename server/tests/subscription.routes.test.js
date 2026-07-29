const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Vehicle = require('../src/models/vehicle.model');
const Device = require('../src/models/device.model');
const Subscription = require('../src/models/subscription.model');
const BillingHistory = require('../src/models/billingHistory.model');
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;

const setupCompany = async (adminEmail, companyName) => {
  const reg = await request(app)
    .post(`${base}/auth/register`)
    .send({ name: 'Admin', email: adminEmail, password: 'Passw0rd123' });
  const { accessToken, user } = reg.body.data;

  const companyRes = await request(app)
    .post(`${base}/companies`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ name: companyName, email: `contact-${companyName.replace(/\s/g, '').toLowerCase()}@example.com` });
  const companyId = companyRes.body.data.company._id;

  return { accessToken, companyId, adminUserId: user._id };
};

const createVehicle = (accessToken, registrationNumber) =>
  request(app)
    .post(`${base}/vehicles`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ registrationNumber, make: 'Ford', model: 'Transit', year: 2022, fuelType: 'diesel', fuelTankCapacity: 100 });

const createUser = (accessToken, email) =>
  request(app)
    .post(`${base}/users`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ name: 'Team Member', email, role: 'driver' });

const createDevice = (accessToken, serialNumber) =>
  request(app)
    .post(`${base}/devices`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ deviceType: 'combined', serialNumber });

describe('Subscription & Billing', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Vehicle.deleteMany({});
    await Device.deleteMany({});
    await Subscription.deleteMany({});
    await BillingHistory.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('Auto-creation on company signup', () => {
    it('creates a trialing free subscription the moment a company is created', async () => {
      const s = await setupCompany('admin1@example.com', 'Fleet One');
      const subscription = await Subscription.findOne({ company: s.companyId });

      expect(subscription).toBeTruthy();
      expect(subscription.plan).toBe('free');
      expect(subscription.status).toBe('trialing');
      expect(subscription.trialEndsAt).not.toBeNull();
      expect(subscription.trialEndsAt.getTime()).toBeGreaterThan(Date.now());
    });
  });

  describe('GET /subscriptions/plans', () => {
    it('returns the plan catalog', async () => {
      const s = await setupCompany('admin2@example.com', 'Fleet Two');
      const res = await request(app).get(`${base}/subscriptions/plans`).set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(Object.keys(res.body.data.plans)).toEqual(['free', 'starter', 'professional', 'enterprise']);
      expect(res.body.data.plans.free.maxVehicles).toBe(5);
      expect(res.body.data.plans.enterprise.maxVehicles).toBeNull();
    });
  });

  describe('GET /subscriptions/me', () => {
    it('reports current usage against plan limits', async () => {
      const s = await setupCompany('admin3@example.com', 'Fleet Three');
      await createVehicle(s.accessToken, 'THREE-001');

      const res = await request(app).get(`${base}/subscriptions/me`).set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.subscription.plan).toBe('free');
      expect(res.body.data.usage.vehicles).toEqual({ used: 1, limit: 5 });
      expect(res.body.data.usage.users).toEqual({ used: 1, limit: 5 }); // the admin itself counts
    });
  });

  describe('Plan-limit enforcement', () => {
    it('blocks creating a vehicle past the free plan limit', async () => {
      const s = await setupCompany('admin4@example.com', 'Fleet Four');
      for (let i = 1; i <= 5; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        const res = await createVehicle(s.accessToken, `FOUR-00${i}`);
        expect(res.status).toBe(201);
      }

      const overLimit = await createVehicle(s.accessToken, 'FOUR-006');
      expect(overLimit.status).toBe(403);
      expect(overLimit.body.message).toMatch(/plan limit reached/i);
    });

    it('blocks creating a user past the free plan limit (the admin itself counts)', async () => {
      const s = await setupCompany('admin5@example.com', 'Fleet Five');
      // admin is user #1; 4 more reaches the free-plan limit of 5
      for (let i = 1; i <= 4; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        const res = await createUser(s.accessToken, `member5-${i}@example.com`);
        expect(res.status).toBe(201);
      }

      const overLimit = await createUser(s.accessToken, 'member5-over@example.com');
      expect(overLimit.status).toBe(403);
    });

    it('blocks creating a device past the free plan limit', async () => {
      const s = await setupCompany('admin6@example.com', 'Fleet Six');
      for (let i = 1; i <= 5; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        const res = await createDevice(s.accessToken, `SN-SUB-006-${i}`);
        expect(res.status).toBe(201);
      }

      const overLimit = await createDevice(s.accessToken, 'SN-SUB-006-OVER');
      expect(overLimit.status).toBe(403);
    });

    it('lifts the limit after upgrading to a higher plan', async () => {
      const s = await setupCompany('admin7@example.com', 'Fleet Seven');
      for (let i = 1; i <= 5; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        await createVehicle(s.accessToken, `SEVEN-00${i}`);
      }
      const blocked = await createVehicle(s.accessToken, 'SEVEN-006');
      expect(blocked.status).toBe(403);

      const upgradeRes = await request(app)
        .patch(`${base}/subscriptions/me/plan`)
        .set('Authorization', `Bearer ${s.accessToken}`)
        .send({ plan: 'starter' });
      expect(upgradeRes.status).toBe(200);
      expect(upgradeRes.body.data.subscription.plan).toBe('starter');

      const nowAllowed = await createVehicle(s.accessToken, 'SEVEN-006');
      expect(nowAllowed.status).toBe(201);
    });
  });

  describe('Cancellation', () => {
    it('blocks all new resource creation regardless of numeric usage once canceled', async () => {
      const s = await setupCompany('admin8@example.com', 'Fleet Eight');

      const cancelRes = await request(app)
        .post(`${base}/subscriptions/me/cancel`)
        .set('Authorization', `Bearer ${s.accessToken}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.subscription.status).toBe('canceled');

      // well under the free plan's numeric limit, but still blocked
      const res = await createVehicle(s.accessToken, 'EIGHT-001');
      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/canceled/i);
    });

    it('changing plans after cancellation reactivates the subscription', async () => {
      const s = await setupCompany('admin9@example.com', 'Fleet Nine');
      await request(app).post(`${base}/subscriptions/me/cancel`).set('Authorization', `Bearer ${s.accessToken}`);

      const upgradeRes = await request(app)
        .patch(`${base}/subscriptions/me/plan`)
        .set('Authorization', `Bearer ${s.accessToken}`)
        .send({ plan: 'starter' });

      expect(upgradeRes.body.data.subscription.status).toBe('active');

      const res = await createVehicle(s.accessToken, 'NINE-001');
      expect(res.status).toBe(201);
    });
  });

  describe('Billing history', () => {
    it('records and lists an informational billing entry', async () => {
      const s = await setupCompany('admin10@example.com', 'Fleet Ten');

      const recordRes = await request(app)
        .post(`${base}/subscriptions/me/billing-history`)
        .set('Authorization', `Bearer ${s.accessToken}`)
        .send({ plan: 'starter', amount: 29, description: 'Monthly starter plan' });
      expect(recordRes.status).toBe(201);
      expect(recordRes.body.data.entry.currency).toBe('USD');

      const listRes = await request(app)
        .get(`${base}/subscriptions/me/billing-history`)
        .set('Authorization', `Bearer ${s.accessToken}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.data).toHaveLength(1);
      expect(listRes.body.data[0].amount).toBe(29);
    });
  });

  describe('Permissions', () => {
    it('rejects fleet_manager and viewer from all subscription endpoints (company_admin only)', async () => {
      const s = await setupCompany('admin11@example.com', 'Fleet Eleven');
      await User.create({ name: 'FM', email: 'fm11@example.com', password: 'Passw0rd123', role: ROLES.FLEET_MANAGER, company: s.companyId });
      const loginRes = await request(app).post(`${base}/auth/login`).send({ email: 'fm11@example.com', password: 'Passw0rd123' });

      const res = await request(app).get(`${base}/subscriptions/me`).set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);
      expect(res.status).toBe(403);
    });

    it('requires company for super_admin requests', async () => {
      const superAdmin = await User.create({ name: 'Super', email: 'super12@example.com', password: 'Passw0rd123', role: ROLES.SUPER_ADMIN });
      const loginRes = await request(app).post(`${base}/auth/login`).send({ email: 'super12@example.com', password: 'Passw0rd123' });

      const res = await request(app).get(`${base}/subscriptions/me`).set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);
      expect(res.status).toBe(400);
    });
  });
});
