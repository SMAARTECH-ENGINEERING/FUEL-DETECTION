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
const Alert = require('../src/models/alert.model');
const { ROLES } = require('../src/constants/roles');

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
    .send({
      registrationNumber,
      make: 'Ford',
      model: 'Transit',
      year: 2022,
      fuelType: 'diesel',
      fuelTankCapacity: 100,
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

  return { accessToken, companyId, vehicleId, deviceId, apiKey: apiKeyRes.body.data.apiKey };
};

const triggerTheftAlert = async (apiKey) => {
  await request(app)
    .post(`${base}/telemetry`)
    .set('X-Device-Api-Key', apiKey)
    .send({
      timestamp: new Date(Date.now() - 120000).toISOString(),
      fuelLevel: 90,
      speed: 0,
      odometer: 100,
    });
  await request(app)
    .post(`${base}/telemetry`)
    .set('X-Device-Api-Key', apiKey)
    .send({
      timestamp: new Date().toISOString(),
      fuelLevel: 60,
      speed: 0,
      odometer: 100,
    });
};

describe('Alerts (unified inbox)', () => {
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
    await Alert.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('Creation (via the theft:alert event chain)', () => {
    it('creates a generic Alert referencing the TheftAlert once the whole chain resolves', async () => {
      const setup = await setupInstalledDevice('admin1@example.com', 'Fleet One', 'ONE-001', 'SN-A-001');
      await triggerTheftAlert(setup.apiKey);

      const theftAlert = await TheftAlert.findOne({ vehicle: setup.vehicleId });
      const alerts = await Alert.find({ vehicle: setup.vehicleId });

      expect(alerts).toHaveLength(1);
      expect(alerts[0].type).toBe('theft');
      expect(alerts[0].sourceModel).toBe('TheftAlert');
      expect(alerts[0].sourceId.toString()).toBe(theftAlert._id.toString());
      expect(alerts[0].severity).toBe(theftAlert.severity);
      expect(alerts[0].status).toBe('unread');
      expect(alerts[0].title).toMatch(/theft/i);
    });
  });

  describe('GET /alerts', () => {
    it('lists alerts scoped to the caller company', async () => {
      const setup1 = await setupInstalledDevice('admin2@example.com', 'Fleet Two', 'TWO-001', 'SN-A-002');
      const setup2 = await setupInstalledDevice('admin3@example.com', 'Fleet Three', 'THREE-001', 'SN-A-003');
      await triggerTheftAlert(setup1.apiKey);
      await triggerTheftAlert(setup2.apiKey);

      const res = await request(app).get(`${base}/alerts`).set('Authorization', `Bearer ${setup1.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].vehicle).toBe(setup1.vehicleId);
    });

    it('lets viewer list alerts (upgraded permission) but rejects driver-role management', async () => {
      const setup = await setupInstalledDevice('admin4@example.com', 'Fleet Four', 'FOUR-001', 'SN-A-004');
      await triggerTheftAlert(setup.apiKey);
      const alert = await Alert.findOne({ vehicle: setup.vehicleId });

      await User.create({
        name: 'V',
        email: 'viewer4@example.com',
        password: 'Passw0rd123',
        role: ROLES.VIEWER,
        company: setup.companyId,
      });
      const viewerLogin = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'viewer4@example.com', password: 'Passw0rd123' });
      const listRes = await request(app)
        .get(`${base}/alerts`)
        .set('Authorization', `Bearer ${viewerLogin.body.data.accessToken}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.data).toHaveLength(1);

      await User.create({
        name: 'D',
        email: 'driver4@example.com',
        password: 'Passw0rd123',
        role: ROLES.DRIVER,
        company: setup.companyId,
      });
      const driverLogin = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'driver4@example.com', password: 'Passw0rd123' });
      const patchRes = await request(app)
        .patch(`${base}/alerts/${alert._id}/read`)
        .set('Authorization', `Bearer ${driverLogin.body.data.accessToken}`);
      expect(patchRes.status).toBe(403);
    });
  });

  describe('GET /alerts/:id', () => {
    it('populates the underlying TheftAlert source record', async () => {
      const setup = await setupInstalledDevice('admin5@example.com', 'Fleet Five', 'FIVE-001', 'SN-A-005');
      await triggerTheftAlert(setup.apiKey);
      const alert = await Alert.findOne({ vehicle: setup.vehicleId });

      const res = await request(app)
        .get(`${base}/alerts/${alert._id}`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.alert.sourceId).toHaveProperty('dropPercent');
      expect(res.body.data.alert.sourceId).toHaveProperty('wasStationary');
    });

    it("rejects a company_admin viewing another company's alert", async () => {
      const setup1 = await setupInstalledDevice('admin6@example.com', 'Fleet Six', 'SIX-001', 'SN-A-006');
      const setup2 = await setupInstalledDevice('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SN-A-007');
      await triggerTheftAlert(setup2.apiKey);
      const alert = await Alert.findOne({ vehicle: setup2.vehicleId });

      const res = await request(app)
        .get(`${base}/alerts/${alert._id}`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('Read/unread/dismiss lifecycle', () => {
    it('toggles read and unread freely, then dismisses (terminal)', async () => {
      const setup = await setupInstalledDevice('admin8@example.com', 'Fleet Eight', 'EIGHT-001', 'SN-A-008');
      await triggerTheftAlert(setup.apiKey);
      const alert = await Alert.findOne({ vehicle: setup.vehicleId });

      const readRes = await request(app)
        .patch(`${base}/alerts/${alert._id}/read`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(readRes.status).toBe(200);
      expect(readRes.body.data.alert.status).toBe('read');
      expect(readRes.body.data.alert.readAt).not.toBeNull();

      const unreadRes = await request(app)
        .patch(`${base}/alerts/${alert._id}/unread`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(unreadRes.status).toBe(200);
      expect(unreadRes.body.data.alert.status).toBe('unread');
      expect(unreadRes.body.data.alert.readAt).toBeNull();

      const dismissRes = await request(app)
        .patch(`${base}/alerts/${alert._id}/dismiss`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(dismissRes.status).toBe(200);
      expect(dismissRes.body.data.alert.status).toBe('dismissed');

      const reReadAttempt = await request(app)
        .patch(`${base}/alerts/${alert._id}/read`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(reReadAttempt.status).toBe(400);
    });

    it('lets fleet_manager manage alerts (upgraded permission)', async () => {
      const setup = await setupInstalledDevice('admin9@example.com', 'Fleet Nine', 'NINE-001', 'SN-A-009');
      await triggerTheftAlert(setup.apiKey);
      const alert = await Alert.findOne({ vehicle: setup.vehicleId });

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

      const res = await request(app)
        .patch(`${base}/alerts/${alert._id}/dismiss`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.alert.status).toBe('dismissed');
    });
  });

  describe('PATCH /alerts/mark-all-read', () => {
    it('marks only unread alerts in the caller company as read', async () => {
      const setup1 = await setupInstalledDevice('admin10@example.com', 'Fleet Ten', 'TEN-001', 'SN-A-010');
      const setup2 = await setupInstalledDevice('admin11@example.com', 'Fleet Eleven', 'ELEVEN-001', 'SN-A-011');
      await triggerTheftAlert(setup1.apiKey);
      await triggerTheftAlert(setup2.apiKey);

      const res = await request(app)
        .patch(`${base}/alerts/mark-all-read`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.modified).toBe(1);

      const company1Alert = await Alert.findOne({ vehicle: setup1.vehicleId });
      const company2Alert = await Alert.findOne({ vehicle: setup2.vehicleId });
      expect(company1Alert.status).toBe('read');
      expect(company2Alert.status).toBe('unread');
    });
  });
});
