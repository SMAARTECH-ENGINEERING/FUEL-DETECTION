const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Vehicle = require('../src/models/vehicle.model');
const Device = require('../src/models/device.model');
const Driver = require('../src/models/driver.model');
const Telemetry = require('../src/models/telemetry.model');
const Trip = require('../src/models/trip.model');
const { runStaleTripCleanup } = require('../src/jobs/staleTripCleanup.job');
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;
const T0 = new Date('2026-01-01T10:00:00.000Z').getTime();
const minutes = (n) => new Date(T0 + n * 60000).toISOString();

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

const sendReading = (apiKey, overrides = {}) =>
  request(app).post(`${base}/telemetry`).set('X-Device-Api-Key', apiKey).send({ ...overrides });

describe('Trip Management', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Vehicle.deleteMany({});
    await Device.deleteMany({});
    await Driver.deleteMany({});
    await Telemetry.deleteMany({});
    await Trip.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('Trip start/end detection (via telemetry ingest)', () => {
    it('starts a trip on a moving reading and does not end it on a brief stop', async () => {
      const setup = await setupInstalledDevice('admin1@example.com', 'Fleet One', 'ONE-001', 'SN-TR-001');

      await sendReading(setup.apiKey, {
        timestamp: minutes(0),
        location: { lat: 10, lng: 20 },
        speed: 60,
        odometer: 1000,
      });

      let trips = await Trip.find({ vehicle: setup.vehicleId });
      expect(trips).toHaveLength(1);
      expect(trips[0].status).toBe('in_progress');
      expect(trips[0].startOdometer).toBe(1000);

      // brief stop, only 1 minute since last movement -> should NOT close
      await sendReading(setup.apiKey, {
        timestamp: minutes(1),
        location: { lat: 10, lng: 20.05 },
        speed: 0,
        odometer: 1000,
      });

      trips = await Trip.find({ vehicle: setup.vehicleId });
      expect(trips).toHaveLength(1);
      expect(trips[0].status).toBe('in_progress');
    });

    it('completes a trip once inactive past the timeout, using odometer for distance', async () => {
      const setup = await setupInstalledDevice('admin2@example.com', 'Fleet Two', 'TWO-001', 'SN-TR-002');

      await sendReading(setup.apiKey, {
        timestamp: minutes(0),
        location: { lat: 10, lng: 20 },
        speed: 60,
        odometer: 1000,
      });
      await sendReading(setup.apiKey, {
        timestamp: minutes(10),
        location: { lat: 10.05, lng: 20.05 },
        speed: 50,
        odometer: 1005,
      });
      // stationary but only 1 min since last movement (minute 10) -> no close yet
      await sendReading(setup.apiKey, {
        timestamp: minutes(11),
        location: { lat: 10.05, lng: 20.05 },
        speed: 0,
        odometer: 1005,
      });
      // stationary, now 6 min since last movement (minute 10) -> closes
      await sendReading(setup.apiKey, {
        timestamp: minutes(16),
        location: { lat: 10.05, lng: 20.05 },
        speed: 0,
        odometer: 1005,
      });

      const trips = await Trip.find({ vehicle: setup.vehicleId });
      expect(trips).toHaveLength(1);
      const trip = trips[0];
      expect(trip.status).toBe('completed');
      expect(trip.endTime.toISOString()).toBe(minutes(10));
      expect(trip.distanceKm).toBe(5);
      expect(trip.durationSeconds).toBe(600);
      expect(trip.avgSpeed).toBe(30);
      expect(trip.maxSpeed).toBe(60);
    });

    it('falls back to haversine-summed distance when odometer is unavailable', async () => {
      const setup = await setupInstalledDevice('admin3@example.com', 'Fleet Three', 'THREE-001', 'SN-TR-003');

      await sendReading(setup.apiKey, { timestamp: minutes(0), location: { lat: 10, lng: 20 }, speed: 60 });
      await sendReading(setup.apiKey, { timestamp: minutes(10), location: { lat: 10.05, lng: 20 }, speed: 50 });
      await sendReading(setup.apiKey, { timestamp: minutes(16), location: { lat: 10.05, lng: 20 }, speed: 0 });

      const trip = await Trip.findOne({ vehicle: setup.vehicleId });
      expect(trip.status).toBe('completed');
      // 0.05 degrees of latitude is roughly 5.55km
      expect(trip.distanceKm).toBeCloseTo(5.55, 0);
    });

    it("snapshots the vehicle's currently assigned driver at trip start", async () => {
      const setup = await setupInstalledDevice('admin4@example.com', 'Fleet Four', 'FOUR-001', 'SN-TR-004');

      const driverUserRes = await request(app)
        .post(`${base}/users`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ name: 'Driver One', email: 'driver4@example.com', role: ROLES.DRIVER });
      const driverProfileRes = await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          userId: driverUserRes.body.data.user._id,
          licenseNumber: 'LIC-TR-004',
          licenseExpiry: '2030-01-01',
        });
      const driverId = driverProfileRes.body.data.driver._id;
      await request(app)
        .post(`${base}/vehicles/${setup.vehicleId}/assign-driver`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ driverId });

      await sendReading(setup.apiKey, { timestamp: minutes(0), location: { lat: 10, lng: 20 }, speed: 60 });

      const trip = await Trip.findOne({ vehicle: setup.vehicleId });
      expect(trip.driver.toString()).toBe(driverId);
    });
  });

  describe('GET /trips', () => {
    it('scopes a driver to only their own trips', async () => {
      const setup = await setupInstalledDevice('admin5@example.com', 'Fleet Five', 'FIVE-001', 'SN-TR-005');

      const driverUserRes = await request(app)
        .post(`${base}/users`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ name: 'Driver Five', email: 'driver5@example.com', role: ROLES.DRIVER });
      const driverProfileRes = await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          userId: driverUserRes.body.data.user._id,
          licenseNumber: 'LIC-TR-005',
          licenseExpiry: '2030-01-01',
        });
      await request(app)
        .post(`${base}/vehicles/${setup.vehicleId}/assign-driver`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ driverId: driverProfileRes.body.data.driver._id });

      await sendReading(setup.apiKey, { timestamp: minutes(0), location: { lat: 10, lng: 20 }, speed: 60 });

      // give the driver a known password (their real one is an unknown invite token)
      const driverDoc = await User.findOne({ email: 'driver5@example.com' }).select('+password');
      driverDoc.password = 'Passw0rd123';
      await driverDoc.save();
      const driverLoginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'driver5@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .get(`${base}/trips`)
        .set('Authorization', `Bearer ${driverLoginRes.body.data.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });

    it('lets viewer list trips (upgraded permission)', async () => {
      const setup = await setupInstalledDevice('admin6@example.com', 'Fleet Six', 'SIX-001', 'SN-TR-006');
      await sendReading(setup.apiKey, { timestamp: minutes(0), location: { lat: 10, lng: 20 }, speed: 60 });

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

      const res = await request(app).get(`${base}/trips`).set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });
  });

  describe('GET /trips/vehicles/:vehicleId/current', () => {
    it('returns the in-progress trip, and 404 once none exists', async () => {
      const setup = await setupInstalledDevice('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SN-TR-007');

      const notYet = await request(app)
        .get(`${base}/trips/vehicles/${setup.vehicleId}/current`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(notYet.status).toBe(404);

      await sendReading(setup.apiKey, { timestamp: minutes(0), location: { lat: 10, lng: 20 }, speed: 60 });

      const res = await request(app)
        .get(`${base}/trips/vehicles/${setup.vehicleId}/current`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.trip.status).toBe('in_progress');
    });

    it("rejects a company_admin viewing another company's vehicle", async () => {
      const setup1 = await setupInstalledDevice('admin8@example.com', 'Fleet Eight', 'EIGHT-001', 'SN-TR-008');
      const setup2 = await setupInstalledDevice('admin9@example.com', 'Fleet Nine', 'NINE-001', 'SN-TR-009');

      const res = await request(app)
        .get(`${base}/trips/vehicles/${setup2.vehicleId}/current`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('Stale trip cleanup (node-cron job logic)', () => {
    it('force-closes a trip whose vehicle stopped reporting entirely', async () => {
      const setup = await setupInstalledDevice('admin10@example.com', 'Fleet Ten', 'TEN-001', 'SN-TR-010');

      await sendReading(setup.apiKey, {
        timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        location: { lat: 10, lng: 20 },
        speed: 60,
        odometer: 500,
      });

      let trip = await Trip.findOne({ vehicle: setup.vehicleId });
      expect(trip.status).toBe('in_progress');

      await runStaleTripCleanup();

      trip = await Trip.findOne({ vehicle: setup.vehicleId });
      expect(trip.status).toBe('completed');
    });

    it('leaves a recently active trip untouched', async () => {
      const setup = await setupInstalledDevice('admin11@example.com', 'Fleet Eleven', 'ELEVEN-001', 'SN-TR-011');

      await sendReading(setup.apiKey, {
        timestamp: new Date().toISOString(),
        location: { lat: 10, lng: 20 },
        speed: 60,
        odometer: 500,
      });

      await runStaleTripCleanup();

      const trip = await Trip.findOne({ vehicle: setup.vehicleId });
      expect(trip.status).toBe('in_progress');
    });
  });
});
