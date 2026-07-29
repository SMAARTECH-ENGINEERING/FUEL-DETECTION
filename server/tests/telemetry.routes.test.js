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

const reading = (overrides = {}) => ({
  timestamp: new Date().toISOString(),
  location: { lat: 12.34, lng: 56.78 },
  speed: 60,
  fuelLevel: 75,
  engineStatus: 'on',
  ...overrides,
});

describe('Telemetry API', () => {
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

  describe('POST /telemetry (device-authenticated ingest)', () => {
    it('ingests a single reading with a valid device API key', async () => {
      const { apiKey } = await setupInstalledDevice('admin1@example.com', 'Fleet One', 'ONE-001', 'SN-T-001');

      const res = await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', apiKey)
        .send(reading());

      expect(res.status).toBe(201);
      expect(res.body.data.count).toBe(1);

      const stored = await Telemetry.findOne({});
      expect(stored.location.lat).toBe(12.34);
      expect(stored.fuelLevel).toBe(75);
    });

    it('ingests a batch of readings', async () => {
      const { apiKey } = await setupInstalledDevice('admin2@example.com', 'Fleet Two', 'TWO-001', 'SN-T-002');

      const res = await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', apiKey)
        .send([reading({ fuelLevel: 80 }), reading({ fuelLevel: 79 }), reading({ fuelLevel: 78 })]);

      expect(res.status).toBe(201);
      expect(res.body.data.count).toBe(3);

      const count = await Telemetry.countDocuments({});
      expect(count).toBe(3);
    });

    it('rejects a missing API key', async () => {
      const res = await request(app).post(`${base}/telemetry`).send(reading());
      expect(res.status).toBe(401);
    });

    it('rejects an invalid API key', async () => {
      const res = await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', 'not-a-real-key')
        .send(reading());
      expect(res.status).toBe(401);
    });

    it('rejects a device that is not installed in any vehicle', async () => {
      const reg = await request(app)
        .post(`${base}/auth/register`)
        .send({ name: 'Admin3', email: 'admin3@example.com', password: 'Passw0rd123' });
      const { accessToken } = reg.body.data;
      await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Fleet Three', email: 'contact3@example.com' });
      const deviceRes = await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ deviceType: 'combined', serialNumber: 'SN-T-003' });
      const apiKeyRes = await request(app)
        .post(`${base}/devices/${deviceRes.body.data.device._id}/api-key`)
        .set('Authorization', `Bearer ${accessToken}`);

      const res = await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', apiKeyRes.body.data.apiKey)
        .send(reading());

      expect(res.status).toBe(400);
    });

    it('rejects readings from a decommissioned device', async () => {
      const setup = await setupInstalledDevice('admin4@example.com', 'Fleet Four', 'FOUR-001', 'SN-T-004');
      await request(app)
        .delete(`${base}/devices/${setup.deviceId}`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      const res = await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', setup.apiKey)
        .send(reading());

      expect(res.status).toBe(403);
    });

    it('rejects a batch larger than 500 readings', async () => {
      const { apiKey } = await setupInstalledDevice('admin5@example.com', 'Fleet Five', 'FIVE-001', 'SN-T-005');
      // Minimal readings (timestamp only) so the payload stays well under the
      // 1mb body limit — this is exercising Joi's array max(500), not body-parser.
      const bigBatch = Array.from({ length: 501 }, () => ({ timestamp: new Date().toISOString() }));

      const res = await request(app).post(`${base}/telemetry`).set('X-Device-Api-Key', apiKey).send(bigBatch);

      expect(res.status).toBe(400);
    });

    it('derives company/vehicle from the device, ignoring any spoofed values in the body', async () => {
      const { apiKey, companyId, vehicleId } = await setupInstalledDevice(
        'admin6@example.com',
        'Fleet Six',
        'SIX-001',
        'SN-T-006'
      );
      const fakeId = new mongoose.Types.ObjectId().toString();

      await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', apiKey)
        .send({ ...reading(), company: fakeId, vehicle: fakeId });

      const stored = await Telemetry.findOne({});
      expect(stored.company.toString()).toBe(companyId);
      expect(stored.vehicle.toString()).toBe(vehicleId);
    });
  });

  describe('GET /telemetry (list, company-scoped, date range)', () => {
    it('lists telemetry scoped to the caller company with a date range filter', async () => {
      const setup1 = await setupInstalledDevice('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SN-T-007');
      const setup2 = await setupInstalledDevice('admin8@example.com', 'Fleet Eight', 'EIGHT-001', 'SN-T-008');

      const oldTs = new Date('2020-01-01').toISOString();
      const newTs = new Date().toISOString();

      await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', setup1.apiKey)
        .send(reading({ timestamp: oldTs }));
      await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', setup1.apiKey)
        .send(reading({ timestamp: newTs }));
      await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', setup2.apiKey)
        .send(reading({ timestamp: newTs }));

      const res = await request(app)
        .get(`${base}/telemetry?timestamp[gte]=2024-01-01`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].vehicle).toBe(setup1.vehicleId);
    });

    it('rejects driver from reading telemetry (not granted in the matrix)', async () => {
      const setup = await setupInstalledDevice('admin9@example.com', 'Fleet Nine', 'NINE-001', 'SN-T-009');
      await User.create({
        name: 'D',
        email: 'driver9@example.com',
        password: 'Passw0rd123',
        role: ROLES.DRIVER,
        company: setup.companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'driver9@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .get(`${base}/telemetry`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);

      expect(res.status).toBe(403);
    });

    it('lets viewer role read telemetry', async () => {
      const setup = await setupInstalledDevice('admin10@example.com', 'Fleet Ten', 'TEN-001', 'SN-T-010');
      await request(app).post(`${base}/telemetry`).set('X-Device-Api-Key', setup.apiKey).send(reading());

      await User.create({
        name: 'V',
        email: 'viewer10@example.com',
        password: 'Passw0rd123',
        role: ROLES.VIEWER,
        company: setup.companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'viewer10@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .get(`${base}/telemetry`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });
  });

  describe('GET /telemetry/latest', () => {
    it('returns the latest reading for a specific vehicle', async () => {
      const setup = await setupInstalledDevice('admin11@example.com', 'Fleet Eleven', 'ELEVEN-001', 'SN-T-011');

      await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', setup.apiKey)
        .send(reading({ timestamp: new Date(Date.now() - 60000).toISOString(), fuelLevel: 90 }));
      await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', setup.apiKey)
        .send(reading({ timestamp: new Date().toISOString(), fuelLevel: 85 }));

      const res = await request(app)
        .get(`${base}/telemetry/latest?vehicle=${setup.vehicleId}`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.fuelLevel).toBe(85);
    });

    it('returns one-per-vehicle fleet-wide when no vehicle is specified', async () => {
      const setup1 = await setupInstalledDevice('admin12@example.com', 'Fleet Twelve', 'TWELVE-001', 'SN-T-012');
      const vehicle2Res = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${setup1.accessToken}`)
        .send({
          registrationNumber: 'TWELVE-002',
          make: 'Ford',
          model: 'Transit',
          year: 2022,
          fuelType: 'diesel',
          fuelTankCapacity: 80,
        });
      const vehicle2Id = vehicle2Res.body.data.vehicle._id;
      const device2Res = await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${setup1.accessToken}`)
        .send({ deviceType: 'combined', serialNumber: 'SN-T-012B' });
      await request(app)
        .post(`${base}/devices/${device2Res.body.data.device._id}/install`)
        .set('Authorization', `Bearer ${setup1.accessToken}`)
        .send({ vehicleId: vehicle2Id });
      const apiKey2Res = await request(app)
        .post(`${base}/devices/${device2Res.body.data.device._id}/api-key`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);

      await request(app).post(`${base}/telemetry`).set('X-Device-Api-Key', setup1.apiKey).send(reading());
      await request(app)
        .post(`${base}/telemetry`)
        .set('X-Device-Api-Key', apiKey2Res.body.data.apiKey)
        .send(reading());

      const res = await request(app)
        .get(`${base}/telemetry/latest`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
    });

    it('returns 404 when no telemetry exists for the requested vehicle', async () => {
      const setup = await setupInstalledDevice('admin13@example.com', 'Fleet Thirteen', 'THIRTEEN-001', 'SN-T-013');

      const res = await request(app)
        .get(`${base}/telemetry/latest?vehicle=${setup.vehicleId}`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(404);
    });
  });
});
