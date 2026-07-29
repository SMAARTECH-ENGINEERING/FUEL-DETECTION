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
const MaintenanceRecord = require('../src/models/maintenanceRecord.model');
const MaintenanceSchedule = require('../src/models/maintenanceSchedule.model');
const Alert = require('../src/models/alert.model');
const { ROLES } = require('../src/constants/roles');
const tokenService = require('../src/services/token.service');

const base = env.apiPrefix;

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

const insertTrip = ({ company, vehicle, startTime, distanceKm, durationSeconds, maxSpeed }) =>
  Trip.create({
    company,
    vehicle,
    status: 'completed',
    startTime,
    endTime: new Date(startTime.getTime() + durationSeconds * 1000),
    startLocation: dummyLocation,
    endLocation: dummyLocation,
    lastMovementAt: startTime,
    lastMovementLocation: dummyLocation,
    distanceKm,
    durationSeconds,
    maxSpeed,
    avgSpeed: maxSpeed / 2,
  });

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

const insertTheftAlert = async ({ company, vehicle, severity, status, dropPercent, dropLiters, detectedAt }) => {
  const fuelEvent = await insertFuelEvent({ company, vehicle, type: 'drop', changeLiters: -dropLiters, detectedAt });
  return TheftAlert.create({
    company,
    vehicle,
    fuelEvent: fuelEvent._id,
    severity,
    status,
    dropPercent,
    dropLiters,
    windowStart: detectedAt,
    windowEnd: detectedAt,
    detectedAt,
  });
};

const insertMaintenanceRecord = ({ company, vehicle, performedBy, type, serviceDate, cost }) =>
  MaintenanceRecord.create({
    company,
    vehicle,
    type,
    serviceDate,
    odometerAtService: 1000,
    cost,
    performedBy,
  });

const insertDueSchedule = ({ company, vehicle, createdBy }) =>
  MaintenanceSchedule.create({
    company,
    vehicle,
    type: 'oil_change',
    intervalKm: 10000,
    lastServiceOdometer: 5000,
    lastServiceDate: new Date(),
    nextDueOdometer: 15000,
    dueAlertedAt: new Date(),
    createdBy,
  });

const insertAlert = ({ company, vehicle, type, severity, status, createdAt }) =>
  Alert.create({
    company,
    vehicle,
    type,
    sourceModel: type === 'theft' ? 'TheftAlert' : type === 'geofence' ? 'GeofenceEvent' : 'MaintenanceSchedule',
    sourceId: new mongoose.Types.ObjectId(),
    severity,
    status,
    title: 'Test alert',
    message: 'Test alert message',
    createdAt,
  });

describe('Reports', () => {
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
    await MaintenanceRecord.deleteMany({});
    await MaintenanceSchedule.deleteMany({});
    await Alert.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('GET /reports/trips', () => {
    it('summarizes trips and breaks them down per vehicle', async () => {
      const s = await setup('admin1@example.com', 'Fleet One', 'ONE-001', 'ONE-002');
      const now = new Date();

      await insertTrip({ company: s.companyId, vehicle: s.vehicle1Id, startTime: now, distanceKm: 50, durationSeconds: 3600, maxSpeed: 80 });
      await insertTrip({ company: s.companyId, vehicle: s.vehicle1Id, startTime: now, distanceKm: 30, durationSeconds: 1800, maxSpeed: 60 });
      await insertTrip({ company: s.companyId, vehicle: s.vehicle2Id, startTime: now, distanceKm: 20, durationSeconds: 900, maxSpeed: 100 });
      // outside the default 30-day window
      await insertTrip({
        company: s.companyId,
        vehicle: s.vehicle1Id,
        startTime: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
        distanceKm: 999,
        durationSeconds: 999,
        maxSpeed: 999,
      });

      const res = await request(app).get(`${base}/reports/trips`).set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary.tripCount).toBe(3);
      expect(res.body.data.summary.totalDistanceKm).toBe(100);
      expect(res.body.data.summary.maxSpeedKmh).toBe(100);
      expect(res.body.data.byVehicle).toHaveLength(2);
      const v1 = res.body.data.byVehicle.find((r) => r.vehicle === s.vehicle1Id);
      expect(v1.tripCount).toBe(2);
      expect(v1.totalDistanceKm).toBe(80);
      expect(v1.registrationNumber).toBe('ONE-001');
    });

    it('scopes to a single vehicle when the vehicle query param is given', async () => {
      const s = await setup('admin2@example.com', 'Fleet Two', 'TWO-001', 'TWO-002');
      const now = new Date();
      await insertTrip({ company: s.companyId, vehicle: s.vehicle1Id, startTime: now, distanceKm: 50, durationSeconds: 3600, maxSpeed: 80 });
      await insertTrip({ company: s.companyId, vehicle: s.vehicle2Id, startTime: now, distanceKm: 20, durationSeconds: 900, maxSpeed: 100 });

      const res = await request(app)
        .get(`${base}/reports/trips?vehicle=${s.vehicle1Id}`)
        .set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary.tripCount).toBe(1);
      expect(res.body.data.byVehicle).toHaveLength(1);
    });

    it('returns CSV when format=csv is requested', async () => {
      const s = await setup('admin3@example.com', 'Fleet Three', 'THREE-001', 'THREE-002');
      await insertTrip({ company: s.companyId, vehicle: s.vehicle1Id, startTime: new Date(), distanceKm: 50, durationSeconds: 3600, maxSpeed: 80 });

      const res = await request(app)
        .get(`${base}/reports/trips?format=csv`)
        .set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      // Column order from a $project stage isn't a stable contract to
      // assert on — check the header is the same set of columns, and that
      // there's exactly one data row beneath it.
      const lines = res.text.split('\n');
      expect(lines[0].split(',').sort()).toEqual(
        ['vehicle', 'registrationNumber', 'tripCount', 'totalDistanceKm', 'totalDurationHours'].sort()
      );
      expect(lines).toHaveLength(2);
    });
  });

  describe('GET /reports/fuel', () => {
    it('summarizes refuel vs drop volumes', async () => {
      const s = await setup('admin4@example.com', 'Fleet Four', 'FOUR-001', 'FOUR-002');
      const now = new Date();
      await insertFuelEvent({ company: s.companyId, vehicle: s.vehicle1Id, type: 'refuel', changeLiters: 40, detectedAt: now });
      await insertFuelEvent({ company: s.companyId, vehicle: s.vehicle1Id, type: 'drop', changeLiters: -10, detectedAt: now });

      const res = await request(app).get(`${base}/reports/fuel`).set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary.refuelCount).toBe(1);
      expect(res.body.data.summary.refuelLiters).toBe(40);
      expect(res.body.data.summary.dropCount).toBe(1);
      expect(res.body.data.summary.dropLiters).toBe(10);
      expect(res.body.data.summary.netChangeLiters).toBe(30);
    });
  });

  describe('GET /reports/theft', () => {
    it('breaks down alerts by severity and status with zero-fill', async () => {
      const s = await setup('admin5@example.com', 'Fleet Five', 'FIVE-001', 'FIVE-002');
      const now = new Date();
      await insertTheftAlert({ company: s.companyId, vehicle: s.vehicle1Id, severity: 'high', status: 'open', dropPercent: 30, dropLiters: 15, detectedAt: now });
      await insertTheftAlert({ company: s.companyId, vehicle: s.vehicle2Id, severity: 'low', status: 'resolved', dropPercent: 8, dropLiters: 5, detectedAt: now });

      const res = await request(app).get(`${base}/reports/theft`).set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary.totalAlerts).toBe(2);
      expect(res.body.data.summary.totalDropLiters).toBe(20);
      expect(res.body.data.summary.bySeverity).toEqual({ low: 1, medium: 0, high: 1 });
      expect(res.body.data.summary.byStatus).toEqual({ open: 1, acknowledged: 0, resolved: 1, false_positive: 0 });
    });
  });

  describe('GET /reports/maintenance', () => {
    it('reports completed-service totals and a live due snapshot', async () => {
      const s = await setup('admin6@example.com', 'Fleet Six', 'SIX-001', 'SIX-002');
      const now = new Date();
      await insertMaintenanceRecord({ company: s.companyId, vehicle: s.vehicle1Id, performedBy: s.adminUserId, type: 'oil_change', serviceDate: now, cost: 45.5 });
      await insertMaintenanceRecord({ company: s.companyId, vehicle: s.vehicle2Id, performedBy: s.adminUserId, type: 'tire_rotation', serviceDate: now, cost: 20 });
      await insertDueSchedule({ company: s.companyId, vehicle: s.vehicle1Id, createdBy: s.adminUserId });

      const res = await request(app).get(`${base}/reports/maintenance`).set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.completed.count).toBe(2);
      expect(res.body.data.completed.totalCost).toBe(65.5);
      expect(res.body.data.due.count).toBe(1);
      expect(res.body.data.due.schedules[0].vehicle).toBe(s.vehicle1Id);
    });
  });

  describe('GET /reports/alerts', () => {
    it('breaks down the unified alert inbox by type/severity/status', async () => {
      const s = await setup('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SEVEN-002');
      const now = new Date();
      await insertAlert({ company: s.companyId, vehicle: s.vehicle1Id, type: 'theft', severity: 'high', status: 'unread', createdAt: now });
      await insertAlert({ company: s.companyId, vehicle: s.vehicle2Id, type: 'maintenance', severity: 'medium', status: 'read', createdAt: now });

      const res = await request(app).get(`${base}/reports/alerts`).set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary.total).toBe(2);
      expect(res.body.data.summary.byType.theft).toBe(1);
      expect(res.body.data.summary.byType.maintenance).toBe(1);
      expect(res.body.data.summary.byType.geofence).toBe(0);
      expect(res.body.data.byVehicle).toHaveLength(2);
    });
  });

  describe('GET /reports/fleet-summary', () => {
    it('aggregates vehicle status counts alongside every other report', async () => {
      const s = await setup('admin8@example.com', 'Fleet Eight', 'EIGHT-001', 'EIGHT-002');
      const now = new Date();

      await request(app)
        .patch(`${base}/vehicles/${s.vehicle2Id}`)
        .set('Authorization', `Bearer ${s.accessToken}`)
        .send({ status: 'maintenance' });

      await insertTrip({ company: s.companyId, vehicle: s.vehicle1Id, startTime: now, distanceKm: 50, durationSeconds: 3600, maxSpeed: 80 });
      await insertFuelEvent({ company: s.companyId, vehicle: s.vehicle1Id, type: 'refuel', changeLiters: 40, detectedAt: now });
      await insertTheftAlert({ company: s.companyId, vehicle: s.vehicle1Id, severity: 'high', status: 'open', dropPercent: 30, dropLiters: 15, detectedAt: now });
      await insertMaintenanceRecord({ company: s.companyId, vehicle: s.vehicle1Id, performedBy: s.adminUserId, type: 'oil_change', serviceDate: now, cost: 45.5 });
      await insertDueSchedule({ company: s.companyId, vehicle: s.vehicle1Id, createdBy: s.adminUserId });
      await insertAlert({ company: s.companyId, vehicle: s.vehicle1Id, type: 'theft', severity: 'high', status: 'unread', createdAt: now });

      const res = await request(app).get(`${base}/reports/fleet-summary`).set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.vehicles.total).toBe(2);
      expect(res.body.data.vehicles.maintenance).toBe(1);
      expect(res.body.data.vehicles.active).toBe(1);
      expect(res.body.data.trips.count).toBe(1);
      expect(res.body.data.fuel.refuelLiters).toBe(40);
      expect(res.body.data.theft.count).toBe(1);
      expect(res.body.data.maintenance.completedCount).toBe(1);
      expect(res.body.data.maintenance.dueCount).toBe(1);
      expect(res.body.data.alerts.total).toBe(1);
    });
  });

  describe('Permissions and scoping', () => {
    it('rejects driver from viewing reports but allows viewer', async () => {
      // Direct token generation (not a real login round-trip): this test is
      // about the permission gate, not the auth flow, which is already
      // covered elsewhere — two extra real bcrypt logins here pushed this
      // test past Jest's default 5000ms timeout under load.
      const s = await setup('admin9@example.com', 'Fleet Nine', 'NINE-001', 'NINE-002');
      const viewerUser = await User.create({ name: 'Viewer', email: 'viewer9@example.com', password: 'Passw0rd123', role: ROLES.VIEWER, company: s.companyId });
      const driverUser = await User.create({ name: 'D', email: 'driveruser9@example.com', password: 'Passw0rd123', role: ROLES.DRIVER, company: s.companyId });

      const viewerToken = tokenService.generateAccessToken(viewerUser);
      const driverToken = tokenService.generateAccessToken(driverUser);

      const viewerRes = await request(app).get(`${base}/reports/fleet-summary`).set('Authorization', `Bearer ${viewerToken}`);
      expect(viewerRes.status).toBe(200);

      const driverRes = await request(app).get(`${base}/reports/fleet-summary`).set('Authorization', `Bearer ${driverToken}`);
      expect(driverRes.status).toBe(403);
    });

    it("rejects a company_admin's report from including another company's data", async () => {
      const s1 = await setup('admin10@example.com', 'Fleet Ten', 'TEN-001', 'TEN-002');
      const s2 = await setup('admin11@example.com', 'Fleet Eleven', 'ELEVEN-001', 'ELEVEN-002');
      const now = new Date();

      await insertTrip({ company: s1.companyId, vehicle: s1.vehicle1Id, startTime: now, distanceKm: 50, durationSeconds: 3600, maxSpeed: 80 });
      await insertTrip({ company: s2.companyId, vehicle: s2.vehicle1Id, startTime: now, distanceKm: 999, durationSeconds: 999, maxSpeed: 999 });

      const res = await request(app).get(`${base}/reports/trips`).set('Authorization', `Bearer ${s1.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary.tripCount).toBe(1);
      expect(res.body.data.summary.totalDistanceKm).toBe(50);
    });
  });
});
