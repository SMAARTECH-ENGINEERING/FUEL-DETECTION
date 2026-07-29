const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Vehicle = require('../src/models/vehicle.model');
const Trip = require('../src/models/trip.model');
const FuelEvent = require('../src/models/fuelEvent.model');
const TheftAlert = require('../src/models/theftAlert.model');
const MaintenanceSchedule = require('../src/models/maintenanceSchedule.model');
const { ROLES } = require('../src/constants/roles');
const tokenService = require('../src/services/token.service');

const base = env.apiPrefix;
const DAY_MS = 24 * 60 * 60 * 1000;

const setup = async (adminEmail, companyName, reg1, reg2) => {
  const reg = await request(app)
    .post(`${base}/auth/register`)
    .send({ name: 'Admin', email: adminEmail, password: 'Passw0rd123' });
  const { accessToken, user } = reg.body.data;

  const companyRes = await request(app)
    .post(`${base}/companies`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ name: companyName, email: `contact-${companyName.replace(/\s/g, '').toLowerCase()}@example.com` });
  const companyId = companyRes.body.data.company._id;

  const v1Res = await request(app)
    .post(`${base}/vehicles`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ registrationNumber: reg1, make: 'Ford', model: 'Transit', year: 2022, fuelType: 'diesel', fuelTankCapacity: 100 });
  const v2Res = await request(app)
    .post(`${base}/vehicles`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ registrationNumber: reg2, make: 'Ford', model: 'Transit', year: 2022, fuelType: 'diesel', fuelTankCapacity: 100 });

  return {
    accessToken,
    companyId,
    adminUserId: user._id,
    vehicle1Id: v1Res.body.data.vehicle._id,
    vehicle2Id: v2Res.body.data.vehicle._id,
  };
};

const dummyLocation = { lat: 10, lng: 20 };

const insertFuelEvent = ({ company, vehicle, type, changeLiters, detectedAt }) =>
  FuelEvent.create({
    company,
    vehicle,
    type,
    previousLevel: 80,
    currentLevel: type === 'refuel' ? 95 : 60,
    changePercent: type === 'refuel' ? 15 : -20,
    changeLiters,
    previousTimestamp: detectedAt,
    currentTimestamp: detectedAt,
    detectedAt,
  });

const insertTheftAlert = async ({ company, vehicle, severity, status, detectedAt }) => {
  const fuelEvent = await insertFuelEvent({ company, vehicle, type: 'drop', changeLiters: -10, detectedAt });
  return TheftAlert.create({
    company,
    vehicle,
    fuelEvent: fuelEvent._id,
    severity,
    status,
    dropPercent: 20,
    dropLiters: 10,
    windowStart: detectedAt,
    windowEnd: detectedAt,
    detectedAt,
  });
};

const insertCompletedTrip = ({ company, vehicle, startTime, distanceKm }) =>
  Trip.create({
    company,
    vehicle,
    status: 'completed',
    startTime,
    endTime: new Date(startTime.getTime() + 3600 * 1000),
    startLocation: dummyLocation,
    lastMovementAt: startTime,
    lastMovementLocation: dummyLocation,
    distanceKm,
  });

describe('AI Prediction', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Vehicle.deleteMany({});
    await Trip.deleteMany({});
    await FuelEvent.deleteMany({});
    await TheftAlert.deleteMany({});
    await MaintenanceSchedule.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('GET /predictions/fuel/:vehicleId', () => {
    it('returns insufficient_data with fewer than 3 days of drop history', async () => {
      const s = await setup('admin1@example.com', 'Fleet One', 'ONE-001', 'ONE-002');
      const now = new Date();
      await insertFuelEvent({ company: s.companyId, vehicle: s.vehicle1Id, type: 'drop', changeLiters: -10, detectedAt: now });

      const res = await request(app)
        .get(`${base}/predictions/fuel/${s.vehicle1Id}`)
        .set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.method).toBe('insufficient_data');
      expect(res.body.data.historyDays).toBe(1);
    });

    it('forecasts using a linear trend once enough daily history exists', async () => {
      const s = await setup('admin2@example.com', 'Fleet Two', 'TWO-001', 'TWO-002');
      const now = new Date();
      // 5 days of increasing daily drop volume: 10, 12, 14, 16, 18 liters/day
      for (let i = 4; i >= 0; i -= 1) {
        const day = new Date(now.getTime() - i * DAY_MS);
        // eslint-disable-next-line no-await-in-loop
        await insertFuelEvent({ company: s.companyId, vehicle: s.vehicle1Id, type: 'drop', changeLiters: -(10 + (4 - i) * 2), detectedAt: day });
      }

      const res = await request(app)
        .get(`${base}/predictions/fuel/${s.vehicle1Id}?days=10`)
        .set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.method).toBe('linear_regression');
      expect(res.body.data.historyDays).toBe(5);
      expect(res.body.data.horizonDays).toBe(10);
      expect(res.body.data.trendLitersPerDay).toBeGreaterThan(0);
      expect(res.body.data.projectedDailyLiters).toBeGreaterThan(18);
    });

    it('rejects an out-of-range forecast horizon', async () => {
      const s = await setup('admin3@example.com', 'Fleet Three', 'THREE-001', 'THREE-002');
      const res = await request(app)
        .get(`${base}/predictions/fuel/${s.vehicle1Id}?days=500`)
        .set('Authorization', `Bearer ${s.accessToken}`);
      expect(res.status).toBe(400);
    });
  });

  describe('GET /predictions/maintenance/:vehicleId', () => {
    it('projects a due date from average daily distance and remaining km', async () => {
      const s = await setup('admin4@example.com', 'Fleet Four', 'FOUR-001', 'FOUR-002');
      const now = new Date();

      await request(app)
        .patch(`${base}/vehicles/${s.vehicle1Id}`)
        .set('Authorization', `Bearer ${s.accessToken}`)
        .send({ odometerReading: 8000 });

      await MaintenanceSchedule.create({
        company: s.companyId,
        vehicle: s.vehicle1Id,
        type: 'oil_change',
        intervalKm: 10000,
        lastServiceOdometer: 5000,
        lastServiceDate: now,
        nextDueOdometer: 15000,
        createdBy: s.adminUserId,
      });

      // 300km over the last 30 days -> avgDailyKm = 10
      await insertCompletedTrip({ company: s.companyId, vehicle: s.vehicle1Id, startTime: now, distanceKm: 300 });

      const res = await request(app)
        .get(`${base}/predictions/maintenance/${s.vehicle1Id}`)
        .set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.avgDailyKm).toBe(10);
      expect(res.body.data.schedules).toHaveLength(1);
      const projection = res.body.data.schedules[0];
      expect(projection.kmRemaining).toBe(7000); // 15000 - 8000
      expect(projection.isOverdue).toBe(false);
      expect(projection.projectedDueDate).not.toBeNull();
      // ~700 days out (7000km / 10km per day) -> sanity-check it's far in the future
      const daysOut = (new Date(projection.projectedDueDate).getTime() - now.getTime()) / DAY_MS;
      expect(daysOut).toBeGreaterThan(600);
      expect(daysOut).toBeLessThan(800);
    });

    it('returns insufficient_data for a schedule with no baseline and no driving history', async () => {
      const s = await setup('admin5@example.com', 'Fleet Five', 'FIVE-001', 'FIVE-002');
      await MaintenanceSchedule.create({
        company: s.companyId,
        vehicle: s.vehicle1Id,
        type: 'inspection',
        intervalDays: 180,
        createdBy: s.adminUserId,
      });

      const res = await request(app)
        .get(`${base}/predictions/maintenance/${s.vehicle1Id}`)
        .set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.schedules[0].method).toBe('insufficient_data');
      expect(res.body.data.schedules[0].projectedDueDate).toBeNull();
    });
  });

  describe('GET /predictions/theft-risk', () => {
    it('scores a single vehicle from severity-weighted alert history', async () => {
      const s = await setup('admin6@example.com', 'Fleet Six', 'SIX-001', 'SIX-002');
      const now = new Date();
      await insertTheftAlert({ company: s.companyId, vehicle: s.vehicle1Id, severity: 'high', status: 'open', detectedAt: now });
      await insertTheftAlert({ company: s.companyId, vehicle: s.vehicle1Id, severity: 'high', status: 'resolved', detectedAt: now });
      await insertTheftAlert({ company: s.companyId, vehicle: s.vehicle1Id, severity: 'low', status: 'resolved', detectedAt: now });

      const res = await request(app)
        .get(`${base}/predictions/theft-risk/${s.vehicle1Id}`)
        .set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      // score = 2*4 (high) + 1*1 (low) = 9 -> medium (>=4, <10)
      expect(res.body.data.riskScore).toBe(9);
      expect(res.body.data.riskLevel).toBe('medium');
      expect(res.body.data.openCount).toBe(1);
      expect(res.body.data.totalAlerts).toBe(3);
    });

    it('lists the fleet sorted by risk score descending', async () => {
      const s = await setup('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SEVEN-002');
      const now = new Date();
      await insertTheftAlert({ company: s.companyId, vehicle: s.vehicle1Id, severity: 'low', status: 'open', detectedAt: now });
      await insertTheftAlert({ company: s.companyId, vehicle: s.vehicle2Id, severity: 'high', status: 'open', detectedAt: now });
      await insertTheftAlert({ company: s.companyId, vehicle: s.vehicle2Id, severity: 'high', status: 'open', detectedAt: now });
      await insertTheftAlert({ company: s.companyId, vehicle: s.vehicle2Id, severity: 'high', status: 'open', detectedAt: now });

      const res = await request(app).get(`${base}/predictions/theft-risk`).set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.vehicles).toHaveLength(2);
      expect(res.body.data.vehicles[0].vehicle).toBe(s.vehicle2Id);
      expect(res.body.data.vehicles[0].riskLevel).toBe('high');
      expect(res.body.data.vehicles[1].vehicle).toBe(s.vehicle1Id);
    });
  });

  describe('Permissions and scoping', () => {
    it('rejects driver from viewing predictions but allows viewer', async () => {
      const s = await setup('admin8@example.com', 'Fleet Eight', 'EIGHT-001', 'EIGHT-002');
      const viewerUser = await User.create({ name: 'Viewer', email: 'viewer8@example.com', password: 'Passw0rd123', role: ROLES.VIEWER, company: s.companyId });
      const driverUser = await User.create({ name: 'D', email: 'driveruser8@example.com', password: 'Passw0rd123', role: ROLES.DRIVER, company: s.companyId });

      const viewerToken = tokenService.generateAccessToken(viewerUser);
      const driverToken = tokenService.generateAccessToken(driverUser);

      const viewerRes = await request(app).get(`${base}/predictions/theft-risk`).set('Authorization', `Bearer ${viewerToken}`);
      expect(viewerRes.status).toBe(200);

      const driverRes = await request(app).get(`${base}/predictions/theft-risk`).set('Authorization', `Bearer ${driverToken}`);
      expect(driverRes.status).toBe(403);
    });

    it("rejects a company_admin's per-vehicle prediction for another company's vehicle", async () => {
      const s1 = await setup('admin9@example.com', 'Fleet Nine', 'NINE-001', 'NINE-002');
      const s2 = await setup('admin10@example.com', 'Fleet Ten', 'TEN-001', 'TEN-002');

      const res = await request(app)
        .get(`${base}/predictions/theft-risk/${s2.vehicle1Id}`)
        .set('Authorization', `Bearer ${s1.accessToken}`);

      expect(res.status).toBe(403);
    });
  });
});
