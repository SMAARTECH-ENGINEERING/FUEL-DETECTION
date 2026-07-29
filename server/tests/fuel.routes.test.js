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
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;

const setupInstalledDevice = async (adminEmail, companyName, registrationNumber, serialNumber, tankCapacity = 100) => {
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

  return { accessToken, companyId, vehicleId, deviceId, apiKey: apiKeyRes.body.data.apiKey };
};

const sendReading = (apiKey, overrides = {}) =>
  request(app)
    .post(`${base}/telemetry`)
    .set('X-Device-Api-Key', apiKey)
    .send({ timestamp: new Date().toISOString(), ...overrides });

describe('Fuel Monitoring', () => {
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
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('Fuel event detection (via telemetry ingest)', () => {
    it('creates a drop FuelEvent when fuel level falls by more than the threshold', async () => {
      const setup = await setupInstalledDevice('admin1@example.com', 'Fleet One', 'ONE-001', 'SN-F-001', 100);

      await sendReading(setup.apiKey, {
        timestamp: new Date(Date.now() - 60000).toISOString(),
        fuelLevel: 80,
      });
      await sendReading(setup.apiKey, {
        timestamp: new Date().toISOString(),
        fuelLevel: 60,
      });

      const events = await FuelEvent.find({ vehicle: setup.vehicleId });
      expect(events).toHaveLength(1);
      expect(events[0].type).toBe('drop');
      expect(events[0].changePercent).toBe(-20);
      expect(events[0].changeLiters).toBe(-20);
    });

    it('creates a refuel FuelEvent when fuel level rises by more than the threshold', async () => {
      const setup = await setupInstalledDevice('admin2@example.com', 'Fleet Two', 'TWO-001', 'SN-F-002', 100);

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
      expect(events[0].changePercent).toBe(70);
    });

    it('does not create a FuelEvent for a change under the threshold', async () => {
      const setup = await setupInstalledDevice('admin3@example.com', 'Fleet Three', 'THREE-001', 'SN-F-003', 100);

      await sendReading(setup.apiKey, {
        timestamp: new Date(Date.now() - 60000).toISOString(),
        fuelLevel: 80,
      });
      await sendReading(setup.apiKey, {
        timestamp: new Date().toISOString(),
        fuelLevel: 78,
      });

      const events = await FuelEvent.find({ vehicle: setup.vehicleId });
      expect(events).toHaveLength(0);
    });

    it('does not create a FuelEvent for the very first fuel reading (nothing to compare)', async () => {
      const setup = await setupInstalledDevice('admin4@example.com', 'Fleet Four', 'FOUR-001', 'SN-F-004', 100);

      await sendReading(setup.apiKey, { fuelLevel: 50 });

      const events = await FuelEvent.find({ vehicle: setup.vehicleId });
      expect(events).toHaveLength(0);
    });
  });

  describe('GET /fuel/vehicles/:vehicleId/current', () => {
    it('returns percent and liters for the latest fuel reading', async () => {
      const setup = await setupInstalledDevice('admin5@example.com', 'Fleet Five', 'FIVE-001', 'SN-F-005', 80);
      await sendReading(setup.apiKey, { fuelLevel: 50 });

      const res = await request(app)
        .get(`${base}/fuel/vehicles/${setup.vehicleId}/current`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.fuelLevelPercent).toBe(50);
      expect(res.body.data.fuelLevelLiters).toBe(40);
    });

    it("rejects a company_admin viewing another company's vehicle", async () => {
      const setup1 = await setupInstalledDevice('admin6@example.com', 'Fleet Six', 'SIX-001', 'SN-F-006');
      const setup2 = await setupInstalledDevice('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SN-F-007');
      await sendReading(setup2.apiKey, { fuelLevel: 50 });

      const res = await request(app)
        .get(`${base}/fuel/vehicles/${setup2.vehicleId}/current`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);

      expect(res.status).toBe(403);
    });

    it('rejects driver role (no fuel:read in the matrix)', async () => {
      const setup = await setupInstalledDevice('admin8@example.com', 'Fleet Eight', 'EIGHT-001', 'SN-F-008');
      await User.create({
        name: 'D',
        email: 'driver8@example.com',
        password: 'Passw0rd123',
        role: ROLES.DRIVER,
        company: setup.companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'driver8@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .get(`${base}/fuel/vehicles/${setup.vehicleId}/current`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('GET /fuel/vehicles/:vehicleId/events', () => {
    it('lists detected events filtered by type', async () => {
      const setup = await setupInstalledDevice('admin9@example.com', 'Fleet Nine', 'NINE-001', 'SN-F-009', 100);
      await sendReading(setup.apiKey, { timestamp: new Date(Date.now() - 120000).toISOString(), fuelLevel: 50 });
      await sendReading(setup.apiKey, { timestamp: new Date(Date.now() - 60000).toISOString(), fuelLevel: 90 }); // refuel
      await sendReading(setup.apiKey, { timestamp: new Date().toISOString(), fuelLevel: 70 }); // drop

      const res = await request(app)
        .get(`${base}/fuel/vehicles/${setup.vehicleId}/events?type=drop`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].type).toBe('drop');
    });
  });

  describe('GET /fuel/vehicles/:vehicleId/consumption', () => {
    it('computes consumed liters accounting for a refuel in the period', async () => {
      const setup = await setupInstalledDevice('admin10@example.com', 'Fleet Ten', 'TEN-001', 'SN-F-010', 100);

      await sendReading(setup.apiKey, {
        timestamp: new Date(Date.now() - 180000).toISOString(),
        fuelLevel: 80,
        odometer: 1000,
      });
      await sendReading(setup.apiKey, {
        timestamp: new Date(Date.now() - 120000).toISOString(),
        fuelLevel: 30,
        odometer: 1050,
      });
      await sendReading(setup.apiKey, {
        timestamp: new Date(Date.now() - 60000).toISOString(),
        fuelLevel: 90,
        odometer: 1050,
      }); // refuel of +60
      await sendReading(setup.apiKey, {
        timestamp: new Date().toISOString(),
        fuelLevel: 60,
        odometer: 1100,
      });

      const res = await request(app)
        .get(`${base}/fuel/vehicles/${setup.vehicleId}/consumption`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      // start 80, end 60, net change -20; total refueled +60 -> consumed = 60 - (-20) = 80%
      expect(res.body.data.startLevelPercent).toBe(80);
      expect(res.body.data.endLevelPercent).toBe(60);
      expect(res.body.data.totalRefueledPercent).toBe(60);
      expect(res.body.data.consumedPercent).toBe(80);
      expect(res.body.data.consumedLiters).toBe(80);
      expect(res.body.data.distanceKm).toBe(100);
      expect(res.body.data.litersPer100Km).toBe(80);
    });

    it('returns 404 when there are no fuel readings for the vehicle', async () => {
      const setup = await setupInstalledDevice('admin11@example.com', 'Fleet Eleven', 'ELEVEN-001', 'SN-F-011');

      const res = await request(app)
        .get(`${base}/fuel/vehicles/${setup.vehicleId}/consumption`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(404);
    });
  });
});
