const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Vehicle = require('../src/models/vehicle.model');
const Device = require('../src/models/device.model');
const Telemetry = require('../src/models/telemetry.model');
const MaintenanceSchedule = require('../src/models/maintenanceSchedule.model');
const MaintenanceRecord = require('../src/models/maintenanceRecord.model');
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

  return { accessToken, companyId, vehicleId, apiKey: apiKeyRes.body.data.apiKey };
};

const sendReading = (apiKey, overrides = {}) =>
  request(app)
    .post(`${base}/telemetry`)
    .set('X-Device-Api-Key', apiKey)
    .send({ timestamp: new Date().toISOString(), ...overrides });

describe('Maintenance', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Vehicle.deleteMany({});
    await Device.deleteMany({});
    await Telemetry.deleteMany({});
    await MaintenanceSchedule.deleteMany({});
    await MaintenanceRecord.deleteMany({});
    await Alert.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('POST /maintenance/schedules (creation + validation)', () => {
    it('creates a km-based schedule', async () => {
      const setup = await setupInstalledDevice('admin1@example.com', 'Fleet One', 'ONE-001', 'SN-MT-001');
      const res = await request(app)
        .post(`${base}/maintenance/schedules`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ vehicle: setup.vehicleId, type: 'oil_change', intervalKm: 10000 });

      expect(res.status).toBe(201);
      expect(res.body.data.schedule.type).toBe('oil_change');
      expect(res.body.data.schedule.status).toBe('active');
      expect(res.body.data.schedule.nextDueOdometer).toBeNull();
    });

    it('seeds nextDueOdometer/nextDueDate when an initial baseline is supplied', async () => {
      const setup = await setupInstalledDevice('admin2@example.com', 'Fleet Two', 'TWO-001', 'SN-MT-002');
      const res = await request(app)
        .post(`${base}/maintenance/schedules`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          vehicle: setup.vehicleId,
          type: 'oil_change',
          intervalKm: 10000,
          lastServiceOdometer: 5000,
          lastServiceDate: new Date().toISOString(),
        });

      expect(res.status).toBe(201);
      expect(res.body.data.schedule.nextDueOdometer).toBe(15000);
    });

    it('rejects a schedule with neither intervalKm nor intervalDays', async () => {
      const setup = await setupInstalledDevice('admin3@example.com', 'Fleet Three', 'THREE-001', 'SN-MT-003');
      const res = await request(app)
        .post(`${base}/maintenance/schedules`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ vehicle: setup.vehicleId, type: 'oil_change' });
      expect(res.status).toBe(400);
    });

    it('rejects a baseline odometer supplied without a baseline date', async () => {
      const setup = await setupInstalledDevice('admin4@example.com', 'Fleet Four', 'FOUR-001', 'SN-MT-004');
      const res = await request(app)
        .post(`${base}/maintenance/schedules`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ vehicle: setup.vehicleId, type: 'oil_change', intervalKm: 10000, lastServiceOdometer: 5000 });
      expect(res.status).toBe(400);
    });

    it('rejects viewer from creating a schedule but allows listing', async () => {
      const setup = await setupInstalledDevice('admin5@example.com', 'Fleet Five', 'FIVE-001', 'SN-MT-005');
      await User.create({
        name: 'V',
        email: 'viewer5@example.com',
        password: 'Passw0rd123',
        role: ROLES.VIEWER,
        company: setup.companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'viewer5@example.com', password: 'Passw0rd123' });

      const createRes = await request(app)
        .post(`${base}/maintenance/schedules`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`)
        .send({ vehicle: setup.vehicleId, type: 'oil_change', intervalKm: 10000 });
      expect(createRes.status).toBe(403);

      const listRes = await request(app)
        .get(`${base}/maintenance/schedules`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);
      expect(listRes.status).toBe(200);
    });
  });

  describe('Odometer-based due detection (via telemetry ingest)', () => {
    it('flags a schedule due once the odometer reaches the threshold, and does not double-alert', async () => {
      const setup = await setupInstalledDevice('admin6@example.com', 'Fleet Six', 'SIX-001', 'SN-MT-006');
      const scheduleRes = await request(app)
        .post(`${base}/maintenance/schedules`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          vehicle: setup.vehicleId,
          type: 'oil_change',
          intervalKm: 10000,
          lastServiceOdometer: 5000,
          lastServiceDate: new Date().toISOString(),
        });
      const scheduleId = scheduleRes.body.data.schedule._id;

      // below threshold — no alert yet
      await sendReading(setup.apiKey, { odometer: 14000 });
      let schedule = await MaintenanceSchedule.findById(scheduleId);
      expect(schedule.dueAlertedAt).toBeNull();

      // crosses the threshold
      await sendReading(setup.apiKey, { odometer: 15200 });
      schedule = await MaintenanceSchedule.findById(scheduleId);
      expect(schedule.dueAlertedAt).not.toBeNull();

      const alerts = await Alert.find({ vehicle: setup.vehicleId });
      expect(alerts).toHaveLength(1);
      expect(alerts[0].type).toBe('maintenance');
      expect(alerts[0].sourceModel).toBe('MaintenanceSchedule');

      // further readings past the threshold must not re-alert
      await sendReading(setup.apiKey, { odometer: 16000 });
      const alertsAfter = await Alert.find({ vehicle: setup.vehicleId });
      expect(alertsAfter).toHaveLength(1);
    });

    it('does not evaluate an inactive schedule', async () => {
      const setup = await setupInstalledDevice('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SN-MT-007');
      const scheduleRes = await request(app)
        .post(`${base}/maintenance/schedules`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          vehicle: setup.vehicleId,
          type: 'oil_change',
          intervalKm: 10000,
          lastServiceOdometer: 5000,
          lastServiceDate: new Date().toISOString(),
        });
      const scheduleId = scheduleRes.body.data.schedule._id;

      await request(app)
        .delete(`${base}/maintenance/schedules/${scheduleId}`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      await sendReading(setup.apiKey, { odometer: 20000 });
      const schedule = await MaintenanceSchedule.findById(scheduleId);
      expect(schedule.dueAlertedAt).toBeNull();
    });
  });

  describe('POST /maintenance/records (logging a completed service)', () => {
    it('logs a record and resets the linked schedule for the next cycle', async () => {
      const setup = await setupInstalledDevice('admin8@example.com', 'Fleet Eight', 'EIGHT-001', 'SN-MT-008');
      const scheduleRes = await request(app)
        .post(`${base}/maintenance/schedules`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          vehicle: setup.vehicleId,
          type: 'oil_change',
          intervalKm: 10000,
          lastServiceOdometer: 5000,
          lastServiceDate: new Date().toISOString(),
        });
      const scheduleId = scheduleRes.body.data.schedule._id;

      // push it into the due state first
      await sendReading(setup.apiKey, { odometer: 15500 });
      let schedule = await MaintenanceSchedule.findById(scheduleId);
      expect(schedule.dueAlertedAt).not.toBeNull();

      // log the completed service against that schedule
      const recordRes = await request(app)
        .post(`${base}/maintenance/records`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          vehicle: setup.vehicleId,
          schedule: scheduleId,
          type: 'oil_change',
          serviceDate: new Date().toISOString(),
          odometerAtService: 15500,
          cost: 45.5,
          vendor: 'QuickLube',
        });
      expect(recordRes.status).toBe(201);

      schedule = await MaintenanceSchedule.findById(scheduleId);
      expect(schedule.dueAlertedAt).toBeNull();
      expect(schedule.nextDueOdometer).toBe(25500);
      expect(schedule.lastServiceOdometer).toBe(15500);

      // a later reading below the new threshold must not re-alert
      await sendReading(setup.apiKey, { odometer: 20000 });
      const alerts = await Alert.find({ vehicle: setup.vehicleId });
      expect(alerts).toHaveLength(1); // only the original due-alert, none from this reading

      // and crossing the new threshold alerts again — a fresh cycle
      await sendReading(setup.apiKey, { odometer: 25600 });
      const alertsAfterNewCycle = await Alert.find({ vehicle: setup.vehicleId });
      expect(alertsAfterNewCycle).toHaveLength(2);
    });

    it('allows an ad-hoc record with no linked schedule', async () => {
      const setup = await setupInstalledDevice('admin9@example.com', 'Fleet Nine', 'NINE-001', 'SN-MT-009');
      const res = await request(app)
        .post(`${base}/maintenance/records`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          vehicle: setup.vehicleId,
          type: 'other',
          serviceDate: new Date().toISOString(),
          odometerAtService: 1000,
          notes: 'Replaced windshield wiper',
        });
      expect(res.status).toBe(201);
      expect(res.body.data.record.schedule).toBeNull();
    });

    it('lists maintenance records for the company', async () => {
      const setup = await setupInstalledDevice('admin10@example.com', 'Fleet Ten', 'TEN-001', 'SN-MT-010');
      await request(app)
        .post(`${base}/maintenance/records`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          vehicle: setup.vehicleId,
          type: 'tire_rotation',
          serviceDate: new Date().toISOString(),
          odometerAtService: 2000,
        });

      const res = await request(app)
        .get(`${base}/maintenance/records`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });
  });

  describe('GET /maintenance/schedules/due', () => {
    it('lists only schedules already flagged due', async () => {
      const setup = await setupInstalledDevice('admin11@example.com', 'Fleet Eleven', 'ELEVEN-001', 'SN-MT-011');
      const scheduleRes = await request(app)
        .post(`${base}/maintenance/schedules`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          vehicle: setup.vehicleId,
          type: 'oil_change',
          intervalKm: 10000,
          lastServiceOdometer: 5000,
          lastServiceDate: new Date().toISOString(),
        });

      // not yet due
      let dueRes = await request(app)
        .get(`${base}/maintenance/schedules/due`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(dueRes.body.data.schedules).toHaveLength(0);

      await sendReading(setup.apiKey, { odometer: 16000 });

      dueRes = await request(app)
        .get(`${base}/maintenance/schedules/due`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(dueRes.body.data.schedules).toHaveLength(1);
      expect(dueRes.body.data.schedules[0]._id).toBe(scheduleRes.body.data.schedule._id);
    });
  });

  describe('Ownership and lifecycle', () => {
    it("rejects a company_admin viewing another company's schedule", async () => {
      const setup1 = await setupInstalledDevice('admin12@example.com', 'Fleet Twelve', 'TWELVE-001', 'SN-MT-012');
      const setup2 = await setupInstalledDevice('admin13@example.com', 'Fleet Thirteen', 'THIRTEEN-001', 'SN-MT-013');
      const scheduleRes = await request(app)
        .post(`${base}/maintenance/schedules`)
        .set('Authorization', `Bearer ${setup2.accessToken}`)
        .send({ vehicle: setup2.vehicleId, type: 'oil_change', intervalKm: 10000 });

      const res = await request(app)
        .get(`${base}/maintenance/schedules/${scheduleRes.body.data.schedule._id}`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);
      expect(res.status).toBe(403);
    });

    it('deactivates then reactivates a schedule', async () => {
      const setup = await setupInstalledDevice('admin14@example.com', 'Fleet Fourteen', 'FOURTEEN-001', 'SN-MT-014');
      const scheduleRes = await request(app)
        .post(`${base}/maintenance/schedules`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ vehicle: setup.vehicleId, type: 'inspection', intervalDays: 180 });
      const scheduleId = scheduleRes.body.data.schedule._id;

      const deactivateRes = await request(app)
        .delete(`${base}/maintenance/schedules/${scheduleId}`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(deactivateRes.status).toBe(200);
      expect(deactivateRes.body.data.schedule.status).toBe('inactive');

      const reactivateRes = await request(app)
        .patch(`${base}/maintenance/schedules/${scheduleId}/reactivate`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(reactivateRes.status).toBe(200);
      expect(reactivateRes.body.data.schedule.status).toBe('active');
    });
  });
});
