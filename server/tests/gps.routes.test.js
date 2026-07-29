const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Vehicle = require('../src/models/vehicle.model');
const Device = require('../src/models/device.model');
const Telemetry = require('../src/models/telemetry.model');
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
      fuelTankCapacity: 80,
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

const sendReading = (apiKey, overrides = {}) =>
  request(app)
    .post(`${base}/telemetry`)
    .set('X-Device-Api-Key', apiKey)
    .send({ timestamp: new Date().toISOString(), location: { lat: 12.34, lng: 56.78 }, speed: 50, ...overrides });

describe('GPS Tracking routes', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Vehicle.deleteMany({});
    await Device.deleteMany({});
    await Telemetry.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('GET /gps/vehicles/:vehicleId/current', () => {
    it('returns the latest location for a vehicle', async () => {
      const setup = await setupInstalledDevice('admin1@example.com', 'Fleet One', 'ONE-001', 'SN-G-001');
      await sendReading(setup.apiKey, { fuelLevel: 90 });
      await sendReading(setup.apiKey, { location: { lat: 1, lng: 2 }, speed: 70 });

      const res = await request(app)
        .get(`${base}/gps/vehicles/${setup.vehicleId}/current`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.location).toEqual({ lat: 1, lng: 2 });
      expect(res.body.data.speed).toBe(70);
      expect(res.body.data).not.toHaveProperty('fuelLevel');
    });

    it("rejects a company_admin viewing another company's vehicle", async () => {
      const setup1 = await setupInstalledDevice('admin2@example.com', 'Fleet Two', 'TWO-001', 'SN-G-002');
      const setup2 = await setupInstalledDevice('admin3@example.com', 'Fleet Three', 'THREE-001', 'SN-G-003');
      await sendReading(setup2.apiKey);

      const res = await request(app)
        .get(`${base}/gps/vehicles/${setup2.vehicleId}/current`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);

      expect(res.status).toBe(403);
    });

    it('returns 404 when the vehicle has no GPS reading yet', async () => {
      const setup = await setupInstalledDevice('admin4@example.com', 'Fleet Four', 'FOUR-001', 'SN-G-004');

      const res = await request(app)
        .get(`${base}/gps/vehicles/${setup.vehicleId}/current`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(404);
    });

    it('rejects driver role (no gps:read in the matrix)', async () => {
      const setup = await setupInstalledDevice('admin5@example.com', 'Fleet Five', 'FIVE-001', 'SN-G-005');
      await User.create({
        name: 'D',
        email: 'driver5@example.com',
        password: 'Passw0rd123',
        role: ROLES.DRIVER,
        company: setup.companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'driver5@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .get(`${base}/gps/vehicles/${setup.vehicleId}/current`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);

      expect(res.status).toBe(403);
    });

    it('lets viewer role read current location', async () => {
      const setup = await setupInstalledDevice('admin6@example.com', 'Fleet Six', 'SIX-001', 'SN-G-006');
      await sendReading(setup.apiKey);
      await User.create({
        name: 'V',
        email: 'viewer6@example.com',
        password: 'Passw0rd123',
        role: ROLES.VIEWER,
        company: setup.companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'viewer6@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .get(`${base}/gps/vehicles/${setup.vehicleId}/current`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);

      expect(res.status).toBe(200);
    });
  });

  describe('GET /gps/vehicles/:vehicleId/history', () => {
    it('returns only readings with a location, in a date range', async () => {
      const setup = await setupInstalledDevice('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SN-G-007');
      await sendReading(setup.apiKey, { timestamp: new Date('2020-01-01').toISOString() });
      await sendReading(setup.apiKey, { timestamp: new Date().toISOString() });
      // a fuel-only reading (no location) should never appear in GPS history
      await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', setup.apiKey)
        .send({ timestamp: new Date().toISOString(), fuelLevel: 60 });

      const res = await request(app)
        .get(`${base}/gps/vehicles/${setup.vehicleId}/history?timestamp[gte]=2024-01-01`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].location).toBeTruthy();
    });
  });

  describe('GET /gps/fleet', () => {
    it('returns one current location per vehicle, company-scoped', async () => {
      const setup1 = await setupInstalledDevice('admin8@example.com', 'Fleet Eight', 'EIGHT-001', 'SN-G-008');
      const setup2 = await setupInstalledDevice('admin9@example.com', 'Fleet Nine', 'NINE-001', 'SN-G-009');
      await sendReading(setup1.apiKey);
      await sendReading(setup2.apiKey);

      const res = await request(app)
        .get(`${base}/gps/fleet`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].vehicle).toBe(setup1.vehicleId);
    });
  });
});
