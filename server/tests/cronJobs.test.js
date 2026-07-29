const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Vehicle = require('../src/models/vehicle.model');
const MaintenanceSchedule = require('../src/models/maintenanceSchedule.model');
const Subscription = require('../src/models/subscription.model');
const Alert = require('../src/models/alert.model');
const { runMaintenanceDueCheck } = require('../src/jobs/maintenanceDueCheck.job');
const { runTrialExpirationCheck } = require('../src/jobs/trialExpiration.job');

const base = env.apiPrefix;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * These two cron job runner functions (as opposed to the scheduleX()
 * wrappers, which just register a real OS timer and are never called in
 * tests on purpose — see each job file's own comment) showed 0% coverage
 * before this file existed: every prior module verified them only via live
 * curl during that module's own build, never through an automated test.
 * Calling the exported run function directly — the same function
 * cron.schedule() would eventually invoke — closes that gap without
 * needing to wait on a real timer.
 */
describe('Cron job runners (direct invocation)', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Vehicle.deleteMany({});
    await MaintenanceSchedule.deleteMany({});
    await Subscription.deleteMany({});
    await Alert.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  const setupCompany = async (adminEmail, companyName, registrationNumber) => {
    const reg = await request(app)
      .post(`${base}/auth/register`)
      .send({ name: 'Admin', email: adminEmail, password: 'Passw0rd123' });
    const { accessToken, user } = reg.body.data;

    const companyRes = await request(app)
      .post(`${base}/companies`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: companyName, email: `contact-${companyName.replace(/\s/g, '').toLowerCase()}@example.com` });
    const companyId = companyRes.body.data.company._id;

    const vehicleRes = await request(app)
      .post(`${base}/vehicles`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ registrationNumber, make: 'Ford', model: 'Transit', year: 2022, fuelType: 'diesel', fuelTankCapacity: 100 });

    return { companyId, adminUserId: user._id, vehicleId: vehicleRes.body.data.vehicle._id };
  };

  describe('runMaintenanceDueCheck', () => {
    it('flags an expired date-based schedule as due and raises a maintenance Alert', async () => {
      const s = await setupCompany('admin1@example.com', 'Fleet One', 'ONE-001');
      const schedule = await MaintenanceSchedule.create({
        company: s.companyId,
        vehicle: s.vehicleId,
        type: 'inspection',
        intervalDays: 180,
        nextDueDate: new Date(Date.now() - DAY_MS), // yesterday — already due
        createdBy: s.adminUserId,
      });

      await runMaintenanceDueCheck();

      const updated = await MaintenanceSchedule.findById(schedule._id);
      expect(updated.dueAlertedAt).not.toBeNull();

      const alert = await Alert.findOne({ sourceModel: 'MaintenanceSchedule', sourceId: schedule._id });
      expect(alert).toBeTruthy();
      expect(alert.type).toBe('maintenance');
    });

    it('does not re-flag a schedule already alerted this cycle, and ignores a not-yet-due schedule', async () => {
      const s = await setupCompany('admin2@example.com', 'Fleet Two', 'TWO-001');
      const alreadyAlerted = await MaintenanceSchedule.create({
        company: s.companyId,
        vehicle: s.vehicleId,
        type: 'inspection',
        intervalDays: 180,
        nextDueDate: new Date(Date.now() - DAY_MS),
        dueAlertedAt: new Date(),
        createdBy: s.adminUserId,
      });
      const notYetDue = await MaintenanceSchedule.create({
        company: s.companyId,
        vehicle: s.vehicleId,
        type: 'oil_change',
        intervalDays: 90,
        nextDueDate: new Date(Date.now() + DAY_MS), // tomorrow
        createdBy: s.adminUserId,
      });

      await runMaintenanceDueCheck();

      const alertCount = await Alert.countDocuments({ sourceModel: 'MaintenanceSchedule' });
      expect(alertCount).toBe(0);

      const stillNull = await MaintenanceSchedule.findById(notYetDue._id);
      expect(stillNull.dueAlertedAt).toBeNull();
      const stillAlerted = await MaintenanceSchedule.findById(alreadyAlerted._id);
      expect(stillAlerted.dueAlertedAt).not.toBeNull();
    });
  });

  describe('runTrialExpirationCheck', () => {
    it('moves an expired trialing subscription to past_due', async () => {
      const s = await setupCompany('admin3@example.com', 'Fleet Three', 'THREE-001');
      await Subscription.findOneAndUpdate({ company: s.companyId }, { trialEndsAt: new Date(Date.now() - DAY_MS) });

      await runTrialExpirationCheck();

      const subscription = await Subscription.findOne({ company: s.companyId });
      expect(subscription.status).toBe('past_due');
    });

    it('leaves a subscription with a future trialEndsAt untouched', async () => {
      const s = await setupCompany('admin4@example.com', 'Fleet Four', 'FOUR-001');

      await runTrialExpirationCheck();

      const subscription = await Subscription.findOne({ company: s.companyId });
      expect(subscription.status).toBe('trialing'); // trialEndsAt is ~14 days out from auto-creation
    });
  });
});
