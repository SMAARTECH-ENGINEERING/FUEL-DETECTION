const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Vehicle = require('../src/models/vehicle.model');
const Device = require('../src/models/device.model');
const Telemetry = require('../src/models/telemetry.model');
const Trip = require('../src/models/trip.model');
const FuelEvent = require('../src/models/fuelEvent.model');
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

const insertDevice = ({ company, vehicle, serialNumber }) =>
  Device.create({ company, vehicle, deviceType: 'combined', serialNumber });

const insertTelemetry = ({ company, vehicle, device, timestamp, location, fuelLevel }) =>
  Telemetry.create({ company, vehicle, device, timestamp, receivedAt: timestamp, location, fuelLevel });

const dummyLocation = { lat: 10, lng: 20 };

const insertTrip = ({ company, vehicle, status, startTime, distanceKm = 0 }) =>
  Trip.create({
    company,
    vehicle,
    status,
    startTime,
    endTime: status === 'completed' ? new Date(startTime.getTime() + 3600 * 1000) : null,
    startLocation: dummyLocation,
    lastMovementAt: startTime,
    lastMovementLocation: dummyLocation,
    distanceKm: status === 'completed' ? distanceKm : null,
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

const insertAlert = ({ company, vehicle, status, createdAt }) =>
  Alert.create({
    company,
    vehicle,
    type: 'theft',
    sourceModel: 'TheftAlert',
    sourceId: new mongoose.Types.ObjectId(),
    severity: 'medium',
    status,
    title: 'Test alert',
    message: 'Test message',
    createdAt,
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

describe('Dashboard', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Vehicle.deleteMany({});
    await Device.deleteMany({});
    await Telemetry.deleteMany({});
    await Trip.deleteMany({});
    await FuelEvent.deleteMany({});
    await MaintenanceSchedule.deleteMany({});
    await Alert.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('GET /dashboard/overview', () => {
    it('aggregates live KPIs across vehicles, devices, alerts, and today activity', async () => {
      const s = await setup('admin1@example.com', 'Fleet One', 'ONE-001', 'ONE-002');
      const now = new Date();
      const longAgo = new Date(now.getTime() - 60 * 60 * 1000); // 1 hour ago -> offline

      await request(app)
        .patch(`${base}/vehicles/${s.vehicle2Id}`)
        .set('Authorization', `Bearer ${s.accessToken}`)
        .send({ status: 'maintenance' });

      const device1 = await insertDevice({ company: s.companyId, vehicle: s.vehicle1Id, serialNumber: 'SN-D-001' });
      const device2 = await insertDevice({ company: s.companyId, vehicle: s.vehicle2Id, serialNumber: 'SN-D-002' });
      await insertTelemetry({ company: s.companyId, vehicle: s.vehicle1Id, device: device1._id, timestamp: now, location: dummyLocation, fuelLevel: 70 });
      await insertTelemetry({ company: s.companyId, vehicle: s.vehicle2Id, device: device2._id, timestamp: longAgo, location: dummyLocation, fuelLevel: 50 });

      await insertTrip({ company: s.companyId, vehicle: s.vehicle1Id, status: 'in_progress', startTime: now });
      await insertTrip({ company: s.companyId, vehicle: s.vehicle2Id, status: 'completed', startTime: now, distanceKm: 25 });

      await insertFuelEvent({ company: s.companyId, vehicle: s.vehicle1Id, type: 'refuel', changeLiters: 40, detectedAt: now });
      await insertFuelEvent({ company: s.companyId, vehicle: s.vehicle1Id, type: 'drop', changeLiters: -10, detectedAt: now });

      await insertAlert({ company: s.companyId, vehicle: s.vehicle1Id, status: 'unread', createdAt: now });
      await insertAlert({ company: s.companyId, vehicle: s.vehicle1Id, status: 'read', createdAt: now });

      await insertDueSchedule({ company: s.companyId, vehicle: s.vehicle1Id, createdBy: s.adminUserId });

      const res = await request(app).get(`${base}/dashboard/overview`).set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.vehicles.total).toBe(2);
      expect(res.body.data.vehicles.active).toBe(1);
      expect(res.body.data.vehicles.maintenance).toBe(1);
      expect(res.body.data.vehicles.onTrip).toBe(1);
      expect(res.body.data.vehicles.idle).toBe(1);
      expect(res.body.data.devices.installed).toBe(2);
      expect(res.body.data.devices.online).toBe(1);
      expect(res.body.data.devices.offline).toBe(1);
      expect(res.body.data.alerts.unread).toBe(1);
      expect(res.body.data.alerts.today).toBe(2);
      // Both trips started today: the in-progress one (distanceKm still
      // null, so it contributes 0) and the completed one (25km) — "today's
      // trips" counts activity that started today, not just finished trips.
      expect(res.body.data.today.tripCount).toBe(2);
      expect(res.body.data.today.distanceKm).toBe(25);
      expect(res.body.data.today.refuelLiters).toBe(40);
      expect(res.body.data.today.dropLiters).toBe(10);
      expect(res.body.data.maintenance.dueCount).toBe(1);
    });
  });

  describe('GET /dashboard/trends', () => {
    it('buckets activity per UTC calendar day with zero-fill for quiet days', async () => {
      const s = await setup('admin2@example.com', 'Fleet Two', 'TWO-001', 'TWO-002');
      const today = new Date();
      const twoDaysAgo = new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000);

      await insertTrip({ company: s.companyId, vehicle: s.vehicle1Id, status: 'completed', startTime: today, distanceKm: 15 });
      await insertTrip({ company: s.companyId, vehicle: s.vehicle1Id, status: 'completed', startTime: twoDaysAgo, distanceKm: 30 });
      await insertFuelEvent({ company: s.companyId, vehicle: s.vehicle1Id, type: 'drop', changeLiters: -8, detectedAt: today });
      await insertAlert({ company: s.companyId, vehicle: s.vehicle1Id, status: 'unread', createdAt: twoDaysAgo });

      const res = await request(app).get(`${base}/dashboard/trends?days=7`).set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.series).toHaveLength(7);
      const todayKey = today.toISOString().slice(0, 10);
      const twoDaysAgoKey = twoDaysAgo.toISOString().slice(0, 10);
      const todayEntry = res.body.data.series.find((e) => e.date === todayKey);
      const pastEntry = res.body.data.series.find((e) => e.date === twoDaysAgoKey);

      expect(todayEntry.tripCount).toBe(1);
      expect(todayEntry.distanceKm).toBe(15);
      expect(todayEntry.fuelConsumedLiters).toBe(8);
      expect(pastEntry.tripCount).toBe(1);
      expect(pastEntry.distanceKm).toBe(30);
      expect(pastEntry.alertCount).toBe(1);

      const quietEntries = res.body.data.series.filter((e) => e.date !== todayKey && e.date !== twoDaysAgoKey);
      quietEntries.forEach((entry) => {
        expect(entry.tripCount).toBe(0);
        expect(entry.distanceKm).toBe(0);
        expect(entry.fuelConsumedLiters).toBe(0);
        expect(entry.alertCount).toBe(0);
      });
    });

    it('rejects an out-of-range days value', async () => {
      const s = await setup('admin3@example.com', 'Fleet Three', 'THREE-001', 'THREE-002');
      const res = await request(app).get(`${base}/dashboard/trends?days=200`).set('Authorization', `Bearer ${s.accessToken}`);
      expect(res.status).toBe(400);
    });
  });

  describe('GET /dashboard/vehicles', () => {
    it('composes location, fuel level, trip status, and maintenance-due per vehicle', async () => {
      const s = await setup('admin4@example.com', 'Fleet Four', 'FOUR-001', 'FOUR-002');
      const now = new Date();

      const device1 = await insertDevice({ company: s.companyId, vehicle: s.vehicle1Id, serialNumber: 'SN-D-004' });
      await insertTelemetry({ company: s.companyId, vehicle: s.vehicle1Id, device: device1._id, timestamp: now, location: dummyLocation, fuelLevel: 65 });
      await insertTrip({ company: s.companyId, vehicle: s.vehicle1Id, status: 'in_progress', startTime: now });
      await insertDueSchedule({ company: s.companyId, vehicle: s.vehicle1Id, createdBy: s.adminUserId });

      const res = await request(app).get(`${base}/dashboard/vehicles`).set('Authorization', `Bearer ${s.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      const v1 = res.body.data.find((v) => v.vehicle === s.vehicle1Id);
      const v2 = res.body.data.find((v) => v.vehicle === s.vehicle2Id);

      expect(v1.onTrip).toBe(true);
      expect(v1.fuelLevel).toBe(65);
      expect(v1.online).toBe(true);
      expect(v1.maintenanceDue).toBe(true);
      expect(v2.onTrip).toBe(false);
      expect(v2.location).toBeNull();
      expect(v2.maintenanceDue).toBe(false);
    });
  });

  describe('Permissions and scoping', () => {
    it('rejects driver from viewing the dashboard but allows viewer', async () => {
      const s = await setup('admin5@example.com', 'Fleet Five', 'FIVE-001', 'FIVE-002');
      const viewerUser = await User.create({ name: 'Viewer', email: 'viewer5@example.com', password: 'Passw0rd123', role: ROLES.VIEWER, company: s.companyId });
      const driverUser = await User.create({ name: 'D', email: 'driveruser5@example.com', password: 'Passw0rd123', role: ROLES.DRIVER, company: s.companyId });

      const viewerToken = tokenService.generateAccessToken(viewerUser);
      const driverToken = tokenService.generateAccessToken(driverUser);

      const viewerRes = await request(app).get(`${base}/dashboard/overview`).set('Authorization', `Bearer ${viewerToken}`);
      expect(viewerRes.status).toBe(200);

      const driverRes = await request(app).get(`${base}/dashboard/overview`).set('Authorization', `Bearer ${driverToken}`);
      expect(driverRes.status).toBe(403);
    });

    it("excludes another company's data from the overview", async () => {
      const s1 = await setup('admin6@example.com', 'Fleet Six', 'SIX-001', 'SIX-002');
      const s2 = await setup('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SEVEN-002');
      const now = new Date();

      await insertTrip({ company: s1.companyId, vehicle: s1.vehicle1Id, status: 'completed', startTime: now, distanceKm: 10 });
      await insertTrip({ company: s2.companyId, vehicle: s2.vehicle1Id, status: 'completed', startTime: now, distanceKm: 999 });

      const res = await request(app).get(`${base}/dashboard/overview`).set('Authorization', `Bearer ${s1.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.today.tripCount).toBe(1);
      expect(res.body.data.today.distanceKm).toBe(10);
    });
  });
});
