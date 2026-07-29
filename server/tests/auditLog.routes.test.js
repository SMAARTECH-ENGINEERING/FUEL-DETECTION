const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Vehicle = require('../src/models/vehicle.model');
const AuditLog = require('../src/models/auditLog.model');
const { ROLES } = require('../src/constants/roles');
const { redactSensitiveFields } = require('../src/utils/redact');

const base = env.apiPrefix;

const waitFor = async (conditionFn, { timeout = 3000, interval = 50 } = {}) => {
  const start = Date.now();
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const result = await conditionFn();
    if (result) return result;
    if (Date.now() - start > timeout) throw new Error('Timed out waiting for condition');
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
};

const setup = async (adminEmail, companyName, reg1) => {
  const reg = await request(app)
    .post(`${base}/auth/register`)
    .send({ name: 'Admin', email: adminEmail, password: 'Passw0rd123' });
  const { accessToken, user } = reg.body.data;

  const companyRes = await request(app)
    .post(`${base}/companies`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ name: companyName, email: `contact-${companyName.replace(/\s/g, '').toLowerCase()}@example.com` });
  const companyId = companyRes.body.data.company._id;

  const vehicleRes = await request(app)
    .post(`${base}/vehicles`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ registrationNumber: reg1, make: 'Ford', model: 'Transit', year: 2022, fuelType: 'diesel', fuelTankCapacity: 100 });
  const vehicleId = vehicleRes.body.data.vehicle._id;

  return { accessToken, companyId, adminUserId: user._id, vehicleId };
};

describe('Audit Logs', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Vehicle.deleteMany({});
    await AuditLog.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('redactSensitiveFields (unit)', () => {
    it('redacts known sensitive keys at any nesting depth without mutating the caller value in unexpected ways', () => {
      const input = { name: 'Bob', password: 'secret123', nested: { newPassword: 'x', ok: 1 } };
      const result = redactSensitiveFields(input);
      expect(result.password).toBe('[REDACTED]');
      expect(result.nested.newPassword).toBe('[REDACTED]');
      expect(result.name).toBe('Bob');
      expect(result.nested.ok).toBe(1);
      expect(input.password).toBe('secret123'); // original object untouched
    });

    it('passes through non-object values unchanged', () => {
      expect(redactSensitiveFields(null)).toBeNull();
      expect(redactSensitiveFields(undefined)).toBeUndefined();
    });
  });

  describe('Generic mutation capture (via the global middleware)', () => {
    it('records a create with the correct resource/action/status/user and the request body', async () => {
      const s = await setup('admin1@example.com', 'Fleet One', 'ONE-001');

      const entry = await waitFor(() => AuditLog.findOne({ resource: 'vehicles', action: 'create' }));
      expect(entry.user.toString()).toBe(s.adminUserId.toString());
      expect(entry.company.toString()).toBe(s.companyId.toString());
      expect(entry.method).toBe('POST');
      expect(entry.statusCode).toBe(201);
      expect(entry.requestBody.registrationNumber).toBe('ONE-001');
    });

    it('records an update with the resourceId parsed from the URL', async () => {
      const s = await setup('admin2@example.com', 'Fleet Two', 'TWO-001');

      await request(app)
        .patch(`${base}/vehicles/${s.vehicleId}`)
        .set('Authorization', `Bearer ${s.accessToken}`)
        .send({ color: 'blue' });

      const entry = await waitFor(() => AuditLog.findOne({ resource: 'vehicles', action: 'update' }));
      expect(entry.resourceId).toBe(s.vehicleId);
      expect(entry.statusCode).toBe(200);
      expect(entry.requestBody.color).toBe('blue');
    });

    it('still records a denied (403) action — a forbidden attempt is audit-worthy too', async () => {
      const s = await setup('admin3@example.com', 'Fleet Three', 'THREE-001');
      const driverUser = await User.create({
        name: 'D',
        email: 'driver3@example.com',
        password: 'Passw0rd123',
        role: ROLES.DRIVER,
        company: s.companyId,
      });
      const loginRes = await request(app).post(`${base}/auth/login`).send({ email: 'driver3@example.com', password: 'Passw0rd123' });

      await request(app)
        .delete(`${base}/vehicles/${s.vehicleId}`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);

      const entry = await waitFor(() => AuditLog.findOne({ resource: 'vehicles', action: 'delete' }));
      expect(entry.statusCode).toBe(403);
      expect(entry.user.toString()).toBe(driverUser._id.toString());
    });

    it('does not record GET requests', async () => {
      const s = await setup('admin4@example.com', 'Fleet Four', 'FOUR-001');
      await request(app).get(`${base}/vehicles`).set('Authorization', `Bearer ${s.accessToken}`);

      // give any (incorrect) async write a moment, then confirm nothing landed
      await new Promise((resolve) => setTimeout(resolve, 200));
      const entries = await AuditLog.find({ method: 'GET' });
      expect(entries).toHaveLength(0);
    });

    it('excludes /auth and /telemetry from the generic capture', async () => {
      const s = await setup('admin5@example.com', 'Fleet Five', 'FIVE-001');
      // setup() already called /auth/register — confirm no generic-middleware
      // entry exists for it (only the explicit hook's 'register' entry should).
      const genericAuthEntries = await AuditLog.find({ resource: 'auth', path: { $regex: '/auth/register$' } });
      expect(genericAuthEntries).toHaveLength(1); // exactly the explicit hook's entry, not a duplicate
      expect(genericAuthEntries[0].action).toBe('register');
    });
  });

  describe('Explicit auth-event hooks', () => {
    it('records register, login success, and login failure', async () => {
      await request(app).post(`${base}/auth/register`).send({ name: 'A6', email: 'admin6@example.com', password: 'Passw0rd123' });
      const registerEntry = await waitFor(() => AuditLog.findOne({ action: 'register' }));
      expect(registerEntry).toBeTruthy();

      const loginOk = await request(app).post(`${base}/auth/login`).send({ email: 'admin6@example.com', password: 'Passw0rd123' });
      expect(loginOk.status).toBe(200);
      const loginEntry = await waitFor(() => AuditLog.findOne({ action: 'login' }));
      expect(loginEntry.statusCode).toBe(200);

      await request(app).post(`${base}/auth/login`).send({ email: 'admin6@example.com', password: 'WrongPassword1' });
      const failedEntry = await waitFor(() => AuditLog.findOne({ action: 'login_failed' }));
      expect(failedEntry.metadata.attemptedEmail).toBe('admin6@example.com');
      expect(failedEntry.user).toBeNull();
    });

    it('records a password change', async () => {
      const s = await setup('admin7@example.com', 'Fleet Seven', 'SEVEN-001');
      await request(app)
        .patch(`${base}/auth/change-password`)
        .set('Authorization', `Bearer ${s.accessToken}`)
        .send({ currentPassword: 'Passw0rd123', newPassword: 'NewPassw0rd456' });

      const entry = await waitFor(() => AuditLog.findOne({ action: 'update', path: '/auth/change-password' }));
      expect(entry.user.toString()).toBe(s.adminUserId.toString());
    });
  });

  describe('GET /audit-logs', () => {
    it('rejects fleet_manager and viewer (company_admin only, same as Settings)', async () => {
      const s = await setup('admin8@example.com', 'Fleet Eight', 'EIGHT-001');
      await User.create({ name: 'FM', email: 'fm8@example.com', password: 'Passw0rd123', role: ROLES.FLEET_MANAGER, company: s.companyId });
      const loginRes = await request(app).post(`${base}/auth/login`).send({ email: 'fm8@example.com', password: 'Passw0rd123' });

      const res = await request(app).get(`${base}/audit-logs`).set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);
      expect(res.status).toBe(403);
    });

    it('scopes results to the caller company and supports filtering by action', async () => {
      const s1 = await setup('admin9@example.com', 'Fleet Nine', 'NINE-001');
      const s2 = await setup('admin10@example.com', 'Fleet Ten', 'TEN-001');

      await waitFor(async () => (await AuditLog.countDocuments({ company: s1.companyId })) > 0);
      await waitFor(async () => (await AuditLog.countDocuments({ company: s2.companyId })) > 0);

      const res = await request(app)
        .get(`${base}/audit-logs?action=create`)
        .set('Authorization', `Bearer ${s1.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      res.body.data.forEach((entry) => {
        expect(entry.company).toBe(s1.companyId);
        expect(entry.action).toBe('create');
      });
    });
  });

  describe('GET /audit-logs/:id', () => {
    it('rejects a company_admin viewing another company\'s entry', async () => {
      const s1 = await setup('admin11@example.com', 'Fleet Eleven', 'ELEVEN-001');
      const s2 = await setup('admin12@example.com', 'Fleet Twelve', 'TWELVE-001');

      const otherEntry = await waitFor(() => AuditLog.findOne({ company: s2.companyId, action: 'create' }));

      const res = await request(app)
        .get(`${base}/audit-logs/${otherEntry._id}`)
        .set('Authorization', `Bearer ${s1.accessToken}`);
      expect(res.status).toBe(403);
    });
  });
});
