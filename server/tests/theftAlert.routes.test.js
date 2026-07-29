const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Vehicle = require('../src/models/vehicle.model');
const Device = require('../src/models/device.model');
const Telemetry = require('../src/models/telemetry.model');
const FuelEvent = require('../src/models/fuelEvent.model');
const TheftAlert = require('../src/models/theftAlert.model');
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;

const setupInstalledDevice = async (adminEmail, companyName, registrationNumber, serialNumber, tankCapacity = 100) => {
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
    .send({
      registrationNumber,
      make: 'Ford',
      model: 'Transit',
      year: 2022,
      fuelType: 'diesel',
      fuelTankCapacity: tankCapacity,
    });
  const vehicleId = vehicleRes.body.data.vehicle._id;

  const deviceRes = await request(app)
    .post(`${base}/devices`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ deviceType: 'combined', serialNumber });
  const deviceId = deviceRes.body.data.device._id;

  await request(app)
    .post(`${base}/devices/${deviceId}/install`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ vehicleId });

  const apiKeyRes = await request(app)
    .post(`${base}/devices/${deviceId}/api-key`)
    .set('Authorization', `Bearer ${accessToken}`);

  return { accessToken, companyId, vehicleId, deviceId, userId: user._id, apiKey: apiKeyRes.body.data.apiKey };
};

const sendReading = (apiKey, overrides = {}) =>
  request(app)
    .post(`${base}/telemetry`)
    .set('X-Device-Api-Key', apiKey)
    .send({ timestamp: new Date().toISOString(), ...overrides });

describe('Fuel Theft Detection', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Vehicle.deleteMany({});
    await Device.deleteMany({});
    await Telemetry.deleteMany({});
    await FuelEvent.deleteMany({});
    await TheftAlert.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('Detection (via telemetry ingest)', () => {
    it('raises a HIGH severity alert for a large drop while the vehicle is stationary', async () => {
      const setup = await setupInstalledDevice('admin1@example.com', 'Fleet One', 'ONE-001', 'SN-T-001', 100);

      await sendReading(setup.apiKey, {
        timestamp: new Date(Date.now() - 120000).toISOString(),
        fuelLevel: 90,
        odometer: 5000,
        speed: 0,
      });
      await sendReading(setup.apiKey, {
        timestamp: new Date().toISOString(),
        fuelLevel: 60,
        odometer: 5000,
        speed: 0,
      });

      const alerts = await TheftAlert.find({ vehicle: setup.vehicleId });
      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe('high');
      expect(alerts[0].wasStationary).toBe(true);
      expect(alerts[0].status).toBe('open');
      expect(alerts[0].dropPercent).toBe(30);
    });

    it('raises only a LOW severity alert for a moderate drop while the vehicle is moving', async () => {
      const setup = await setupInstalledDevice('admin2@example.com', 'Fleet Two', 'TWO-001', 'SN-T-002', 100);

      await sendReading(setup.apiKey, {
        timestamp: new Date(Date.now() - 120000).toISOString(),
        fuelLevel: 90,
        odometer: 5000,
        speed: 80,
      });
      await sendReading(setup.apiKey, {
        timestamp: new Date().toISOString(),
        fuelLevel: 80,
        odometer: 5060,
        speed: 80,
      });

      const alerts = await TheftAlert.find({ vehicle: setup.vehicleId });
      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe('low');
      expect(alerts[0].wasStationary).toBe(false);
    });

    it('raises a MEDIUM severity alert for a very large drop even while moving', async () => {
      const setup = await setupInstalledDevice('admin3@example.com', 'Fleet Three', 'THREE-001', 'SN-T-003', 100);

      await sendReading(setup.apiKey, {
        timestamp: new Date(Date.now() - 120000).toISOString(),
        fuelLevel: 95,
        odometer: 1000,
        speed: 60,
      });
      await sendReading(setup.apiKey, {
        timestamp: new Date().toISOString(),
        fuelLevel: 70,
        odometer: 1050,
        speed: 60,
      });

      const alerts = await TheftAlert.find({ vehicle: setup.vehicleId });
      expect(alerts).toHaveLength(1);
      expect(alerts[0].severity).toBe('medium');
    });

    it('never raises an alert for a refuel event', async () => {
      const setup = await setupInstalledDevice('admin4@example.com', 'Fleet Four', 'FOUR-001', 'SN-T-004', 100);

      await sendReading(setup.apiKey, {
        timestamp: new Date(Date.now() - 60000).toISOString(),
        fuelLevel: 20,
      });
      await sendReading(setup.apiKey, {
        timestamp: new Date().toISOString(),
        fuelLevel: 90,
      });

      const events = await FuelEvent.find({ vehicle: setup.vehicleId });
      expect(events).toHaveLength(1);
      expect(events[0].type).toBe('refuel');

      const alerts = await TheftAlert.find({ vehicle: setup.vehicleId });
      expect(alerts).toHaveLength(0);
    });

    it('defaults to treating unknown movement as non-stationary (no over-alerting on missing data)', async () => {
      const setup = await setupInstalledDevice('admin5@example.com', 'Fleet Five', 'FIVE-001', 'SN-T-005', 100);

      // no odometer, no speed reported anywhere in the window; drop (10pts)
      // stays below the high-severity threshold (15) so this isolates the
      // "unknown movement" branch rather than the "very large drop" branch,
      // which resolves to medium regardless of movement status.
      await sendReading(setup.apiKey, { timestamp: new Date(Date.now() - 60000).toISOString(), fuelLevel: 80 });
      await sendReading(setup.apiKey, { timestamp: new Date().toISOString(), fuelLevel: 70 });

      const alerts = await TheftAlert.find({ vehicle: setup.vehicleId });
      expect(alerts).toHaveLength(1);
      expect(alerts[0].wasStationary).toBeNull();
      expect(alerts[0].severity).toBe('low');
    });
  });

  describe('GET /theft-alerts', () => {
    it('lists alerts scoped to the caller company, filterable by severity', async () => {
      const setup1 = await setupInstalledDevice('admin6@example.com', 'Fleet Six', 'SIX-001', 'SN-T-006', 100);
      const setup2 = await setupInstalledDevice('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SN-T-007', 100);

      await sendReading(setup1.apiKey, { timestamp: new Date(Date.now() - 60000).toISOString(), fuelLevel: 90, speed: 0, odometer: 100 });
      await sendReading(setup1.apiKey, { timestamp: new Date().toISOString(), fuelLevel: 60, speed: 0, odometer: 100 });
      await sendReading(setup2.apiKey, { timestamp: new Date(Date.now() - 60000).toISOString(), fuelLevel: 90, speed: 0, odometer: 100 });
      await sendReading(setup2.apiKey, { timestamp: new Date().toISOString(), fuelLevel: 60, speed: 0, odometer: 100 });

      const res = await request(app)
        .get(`${base}/theft-alerts?severity=high`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].vehicle).toBe(setup1.vehicleId);
    });

    it('rejects viewer from updating status but allows viewing', async () => {
      const setup = await setupInstalledDevice('admin8@example.com', 'Fleet Eight', 'EIGHT-001', 'SN-T-008', 100);
      await sendReading(setup.apiKey, { timestamp: new Date(Date.now() - 60000).toISOString(), fuelLevel: 90, speed: 0, odometer: 100 });
      await sendReading(setup.apiKey, { timestamp: new Date().toISOString(), fuelLevel: 60, speed: 0, odometer: 100 });
      const alert = await TheftAlert.findOne({ vehicle: setup.vehicleId });

      await User.create({
        name: 'V',
        email: 'viewer8@example.com',
        password: 'Passw0rd123',
        role: ROLES.VIEWER,
        company: setup.companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'viewer8@example.com', password: 'Passw0rd123' });

      const listRes = await request(app)
        .get(`${base}/theft-alerts`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);
      expect(listRes.status).toBe(200);

      const patchRes = await request(app)
        .patch(`${base}/theft-alerts/${alert._id}/status`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`)
        .send({ status: 'acknowledged' });
      expect(patchRes.status).toBe(403);
    });

    it('lets fleet_manager acknowledge and resolve an alert (upgraded permission)', async () => {
      const setup = await setupInstalledDevice('admin9@example.com', 'Fleet Nine', 'NINE-001', 'SN-T-009', 100);
      await sendReading(setup.apiKey, { timestamp: new Date(Date.now() - 60000).toISOString(), fuelLevel: 90, speed: 0, odometer: 100 });
      await sendReading(setup.apiKey, { timestamp: new Date().toISOString(), fuelLevel: 60, speed: 0, odometer: 100 });
      const alert = await TheftAlert.findOne({ vehicle: setup.vehicleId });

      await User.create({
        name: 'FM',
        email: 'fm9@example.com',
        password: 'Passw0rd123',
        role: ROLES.FLEET_MANAGER,
        company: setup.companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'fm9@example.com', password: 'Passw0rd123' });
      const fmToken = loginRes.body.data.accessToken;

      const ackRes = await request(app)
        .patch(`${base}/theft-alerts/${alert._id}/status`)
        .set('Authorization', `Bearer ${fmToken}`)
        .send({ status: 'acknowledged' });
      expect(ackRes.status).toBe(200);
      expect(ackRes.body.data.alert.status).toBe('acknowledged');
      expect(ackRes.body.data.alert.acknowledgedAt).not.toBeNull();

      const resolveRes = await request(app)
        .patch(`${base}/theft-alerts/${alert._id}/status`)
        .set('Authorization', `Bearer ${fmToken}`)
        .send({ status: 'resolved', resolutionNotes: 'Driver confirmed authorized top-off measurement error' });
      expect(resolveRes.status).toBe(200);
      expect(resolveRes.body.data.alert.status).toBe('resolved');
      expect(resolveRes.body.data.alert.resolutionNotes).toMatch(/authorized/);
    });

    it('rejects an invalid status transition (resolved cannot be reopened)', async () => {
      const setup = await setupInstalledDevice('admin10@example.com', 'Fleet Ten', 'TEN-001', 'SN-T-010', 100);
      await sendReading(setup.apiKey, { timestamp: new Date(Date.now() - 60000).toISOString(), fuelLevel: 90, speed: 0, odometer: 100 });
      await sendReading(setup.apiKey, { timestamp: new Date().toISOString(), fuelLevel: 60, speed: 0, odometer: 100 });
      const alert = await TheftAlert.findOne({ vehicle: setup.vehicleId });

      await request(app)
        .patch(`${base}/theft-alerts/${alert._id}/status`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ status: 'resolved' });

      const res = await request(app)
        .patch(`${base}/theft-alerts/${alert._id}/status`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ status: 'acknowledged' });

      expect(res.status).toBe(400);
    });

    it("rejects a company_admin viewing another company's alert", async () => {
      const setup1 = await setupInstalledDevice('admin11@example.com', 'Fleet Eleven', 'ELEVEN-001', 'SN-T-011', 100);
      const setup2 = await setupInstalledDevice('admin12@example.com', 'Fleet Twelve', 'TWELVE-001', 'SN-T-012', 100);
      await sendReading(setup2.apiKey, { timestamp: new Date(Date.now() - 60000).toISOString(), fuelLevel: 90, speed: 0, odometer: 100 });
      await sendReading(setup2.apiKey, { timestamp: new Date().toISOString(), fuelLevel: 60, speed: 0, odometer: 100 });
      const alert = await TheftAlert.findOne({ vehicle: setup2.vehicleId });

      const res = await request(app)
        .get(`${base}/theft-alerts/${alert._id}`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);

      expect(res.status).toBe(403);
    });
  });
});
