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
const Settings = require('../src/models/settings.model');
const Alert = require('../src/models/alert.model');
const { ROLES } = require('../src/constants/roles');
const { startOfDayInTimezone } = require('../src/utils/timezone');

const base = env.apiPrefix;

const setupInstalledDevice = async (adminEmail, companyName, registrationNumber, serialNumber) => {
  const reg = await request(app)
    .post(`${base}/auth/register`)
    .send({ name: 'Admin', email: adminEmail, password: 'Passw0rd123' });
  const { accessToken } = reg.body.data;

  const companyRes = await request(app)
    .post(`${base}/companies`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ name: companyName, email: `contact-${companyName.replace(/\s/g, '').toLowerCase()}@example.com` });
  const companyId = companyRes.body.data.company._id;

  const vehicleRes = await request(app)
    .post(`${base}/vehicles`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ registrationNumber, make: 'Ford', model: 'Transit', year: 2022, fuelType: 'diesel', fuelTankCapacity: 100 });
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

  return { accessToken, companyId, vehicleId, apiKey: apiKeyRes.body.data.apiKey };
};

const sendReading = (apiKey, overrides = {}) =>
  request(app)
    .post(`${base}/telemetry`)
    .set('X-Device-Api-Key', apiKey)
    .send({ timestamp: new Date().toISOString(), ...overrides });

describe('Settings', () => {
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
    await Settings.deleteMany({});
    await Alert.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('GET /settings', () => {
    it('returns computed defaults when the company has never customized anything', async () => {
      const setup = await setupInstalledDevice('admin1@example.com', 'Fleet One', 'ONE-001', 'SN-S-001');
      const res = await request(app).get(`${base}/settings`).set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.settings.fuelEventThresholdPercent).toBe(5);
      expect(res.body.data.settings.theftHighSeverityDropPercent).toBe(15);
      expect(res.body.data.settings.timezone).toBe('UTC');
    });

    it('rejects fleet_manager from reading settings (company_admin only)', async () => {
      const setup = await setupInstalledDevice('admin2@example.com', 'Fleet Two', 'TWO-001', 'SN-S-002');
      await User.create({ name: 'FM', email: 'fm2@example.com', password: 'Passw0rd123', role: ROLES.FLEET_MANAGER, company: setup.companyId });
      const loginRes = await request(app).post(`${base}/auth/login`).send({ email: 'fm2@example.com', password: 'Passw0rd123' });

      const res = await request(app).get(`${base}/settings`).set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('PATCH /settings', () => {
    it('upserts settings and persists them for subsequent reads', async () => {
      const setup = await setupInstalledDevice('admin3@example.com', 'Fleet Three', 'THREE-001', 'SN-S-003');

      const patchRes = await request(app)
        .patch(`${base}/settings`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ fuelEventThresholdPercent: 20, timezone: 'Asia/Kolkata' });

      expect(patchRes.status).toBe(200);
      expect(patchRes.body.data.settings.fuelEventThresholdPercent).toBe(20);
      expect(patchRes.body.data.settings.timezone).toBe('Asia/Kolkata');

      const getRes = await request(app).get(`${base}/settings`).set('Authorization', `Bearer ${setup.accessToken}`);
      expect(getRes.body.data.settings.fuelEventThresholdPercent).toBe(20);
      expect(getRes.body.data.settings.theftHighSeverityDropPercent).toBe(15); // untouched field keeps its default
    });

    it('rejects an invalid IANA timezone', async () => {
      const setup = await setupInstalledDevice('admin4@example.com', 'Fleet Four', 'FOUR-001', 'SN-S-004');
      const res = await request(app)
        .patch(`${base}/settings`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ timezone: 'Not/AZone' });
      expect(res.status).toBe(400);
    });

    it('rejects an out-of-range threshold', async () => {
      const setup = await setupInstalledDevice('admin5@example.com', 'Fleet Five', 'FIVE-001', 'SN-S-005');
      const res = await request(app)
        .patch(`${base}/settings`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ fuelEventThresholdPercent: 90 });
      expect(res.status).toBe(400);
    });
  });

  describe('Fuel-event threshold wiring (Module 11)', () => {
    it('a drop below the configured threshold is ignored; above it is detected', async () => {
      const setup = await setupInstalledDevice('admin6@example.com', 'Fleet Six', 'SIX-001', 'SN-S-006');
      await request(app)
        .patch(`${base}/settings`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ fuelEventThresholdPercent: 20 });

      await sendReading(setup.apiKey, { fuelLevel: 80, speed: 10 });
      await sendReading(setup.apiKey, { fuelLevel: 70, speed: 10 }); // 10% drop < 20% threshold
      let events = await FuelEvent.find({ vehicle: setup.vehicleId });
      expect(events).toHaveLength(0);

      await sendReading(setup.apiKey, { fuelLevel: 40, speed: 10 }); // 30% drop >= 20% threshold
      events = await FuelEvent.find({ vehicle: setup.vehicleId });
      expect(events).toHaveLength(1);
      expect(events[0].type).toBe('drop');
    });
  });

  describe('Theft severity threshold wiring (Module 12)', () => {
    it('raising theftHighSeverityDropPercent downgrades a drop that would otherwise be high severity', async () => {
      const setup = await setupInstalledDevice('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SN-S-007');
      await request(app)
        .patch(`${base}/settings`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ theftHighSeverityDropPercent: 50 });

      // stationary (same odometer both readings), 30% drop — 'high' under
      // the default 15% threshold, but 'medium' once the company's
      // threshold is raised to 50%.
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
      expect(alerts[0].severity).toBe('medium');
    });
  });

  describe('Timezone wiring (Module 19 dashboard)', () => {
    it("respects the company's configured timezone for \"today\" boundaries", async () => {
      const setup = await setupInstalledDevice('admin8@example.com', 'Fleet Eight', 'EIGHT-001', 'SN-S-008');
      await request(app)
        .patch(`${base}/settings`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ timezone: 'Asia/Kolkata' });

      const istMidnight = startOfDayInTimezone(new Date(), 'Asia/Kolkata');
      await Alert.create({
        company: setup.companyId,
        vehicle: setup.vehicleId,
        type: 'theft',
        sourceModel: 'TheftAlert',
        sourceId: new mongoose.Types.ObjectId(),
        severity: 'medium',
        status: 'unread',
        title: 'Inside today (IST)',
        message: 'test',
        createdAt: new Date(istMidnight.getTime() + 1000),
      });
      await Alert.create({
        company: setup.companyId,
        vehicle: setup.vehicleId,
        type: 'theft',
        sourceModel: 'TheftAlert',
        sourceId: new mongoose.Types.ObjectId(),
        severity: 'medium',
        status: 'unread',
        title: 'Before today (IST)',
        message: 'test',
        createdAt: new Date(istMidnight.getTime() - 1000),
      });

      const res = await request(app).get(`${base}/dashboard/overview`).set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.alerts.today).toBe(1);
      expect(res.body.data.alerts.unread).toBe(2);
    });
  });
});
