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
const Notification = require('../src/models/notification.model');
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;

const waitFor = async (conditionFn, { timeout = 3000, interval = 50 } = {}) => {
  const start = Date.now();
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const result = await conditionFn();
    if (result) return result;
    if (Date.now() - start > timeout) throw new Error('Timed out waiting for condition');
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
};

const setupInstalledDevice = async (adminEmail, companyName, registrationNumber, serialNumber) => {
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

  return {
    accessToken,
    companyId,
    vehicleId,
    deviceId,
    adminUserId: user._id,
    apiKey: apiKeyRes.body.data.apiKey,
  };
};

const triggerTheftAlert = async (apiKey) => {
  await request(app)
    .post(`${base}/telemetry`)
    .set('X-Device-Api-Key', apiKey)
    .send({ timestamp: new Date(Date.now() - 120000).toISOString(), fuelLevel: 90, speed: 0, odometer: 100 });
  await request(app)
    .post(`${base}/telemetry`)
    .set('X-Device-Api-Key', apiKey)
    .send({ timestamp: new Date().toISOString(), fuelLevel: 60, speed: 0, odometer: 100 });
};

describe('Notifications', () => {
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
    await Notification.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('Fan-out (via the alert:created event)', () => {
    it('notifies the company_admin on both channels, referencing the correct alert', async () => {
      const setup = await setupInstalledDevice('admin1@example.com', 'Fleet One', 'ONE-001', 'SN-N-001');
      await triggerTheftAlert(setup.apiKey);

      const alert = await waitFor(() => Alert.findOne({ vehicle: setup.vehicleId }));
      // Waiting for 2 docs to exist isn't enough: the email notification is
      // created with status 'pending' and only flips to 'sent' after
      // sendEmail() resolves (notification.service.js), a second async step
      // after the doc is created. Wait for that settlement too, or this
      // assertion races the update and intermittently reads 'pending'.
      const notifications = await waitFor(async () => {
        const docs = await Notification.find({ user: setup.adminUserId });
        if (docs.length !== 2) return null;
        return docs.every((doc) => doc.status !== 'pending') ? docs : null;
      });

      const channels = notifications.map((n) => n.channel).sort();
      expect(channels).toEqual(['email', 'in_app']);
      notifications.forEach((n) => {
        expect(n.alert.toString()).toBe(alert._id.toString());
        expect(n.status).toBe('sent');
      });

      const inApp = notifications.find((n) => n.channel === 'in_app');
      expect(inApp.sentAt).not.toBeNull();
      expect(inApp.readAt).toBeNull();
    });

    it('does not notify a viewer or driver (no alert:manage permission)', async () => {
      const setup = await setupInstalledDevice('admin2@example.com', 'Fleet Two', 'TWO-001', 'SN-N-002');
      const viewer = await User.create({
        name: 'V',
        email: 'viewer2@example.com',
        password: 'Passw0rd123',
        role: ROLES.VIEWER,
        company: setup.companyId,
      });
      const driver = await User.create({
        name: 'D',
        email: 'driver2@example.com',
        password: 'Passw0rd123',
        role: ROLES.DRIVER,
        company: setup.companyId,
      });

      await triggerTheftAlert(setup.apiKey);
      await waitFor(() => Notification.findOne({ user: setup.adminUserId }));

      const viewerNotifications = await Notification.find({ user: viewer._id });
      const driverNotifications = await Notification.find({ user: driver._id });
      expect(viewerNotifications).toHaveLength(0);
      expect(driverNotifications).toHaveLength(0);
    });

    it('notifies every notifiable user in the company (company_admin and fleet_manager)', async () => {
      const setup = await setupInstalledDevice('admin3@example.com', 'Fleet Three', 'THREE-001', 'SN-N-003');
      const fleetManager = await User.create({
        name: 'FM',
        email: 'fm3@example.com',
        password: 'Passw0rd123',
        role: ROLES.FLEET_MANAGER,
        company: setup.companyId,
      });

      await triggerTheftAlert(setup.apiKey);

      const adminNotifications = await waitFor(async () => {
        const docs = await Notification.find({ user: setup.adminUserId });
        return docs.length === 2 ? docs : null;
      });
      const fmNotifications = await waitFor(async () => {
        const docs = await Notification.find({ user: fleetManager._id });
        return docs.length === 2 ? docs : null;
      });

      expect(adminNotifications).toHaveLength(2);
      expect(fmNotifications).toHaveLength(2);
    });
  });

  describe('GET /notifications (self-scoped)', () => {
    it("only returns the caller's own notifications, with no permission gate needed", async () => {
      const setup = await setupInstalledDevice('admin4@example.com', 'Fleet Four', 'FOUR-001', 'SN-N-004');
      await triggerTheftAlert(setup.apiKey);
      await waitFor(async () => {
        const docs = await Notification.find({ user: setup.adminUserId });
        return docs.length === 2 ? docs : null;
      });

      const res = await request(app)
        .get(`${base}/notifications`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
    });

    it('filters by channel and read state', async () => {
      const setup = await setupInstalledDevice('admin5@example.com', 'Fleet Five', 'FIVE-001', 'SN-N-005');
      await triggerTheftAlert(setup.apiKey);
      await waitFor(async () => {
        const docs = await Notification.find({ user: setup.adminUserId });
        return docs.length === 2 ? docs : null;
      });

      const emailRes = await request(app)
        .get(`${base}/notifications?channel=email`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(emailRes.body.data).toHaveLength(1);
      expect(emailRes.body.data[0].channel).toBe('email');

      const unreadRes = await request(app)
        .get(`${base}/notifications?read=false`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(unreadRes.body.data).toHaveLength(2);
    });
  });

  describe('GET /notifications/unread-count', () => {
    it('reflects the current unread count', async () => {
      const setup = await setupInstalledDevice('admin6@example.com', 'Fleet Six', 'SIX-001', 'SN-N-006');
      await triggerTheftAlert(setup.apiKey);
      await waitFor(async () => {
        const docs = await Notification.find({ user: setup.adminUserId });
        return docs.length === 2 ? docs : null;
      });

      const res = await request(app)
        .get(`${base}/notifications/unread-count`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.unreadCount).toBe(2);
    });
  });

  describe('PATCH /notifications/:id/read', () => {
    it('marks a notification read and enforces ownership', async () => {
      const setup = await setupInstalledDevice('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SN-N-007');
      const other = await User.create({
        name: 'Other Admin',
        email: 'other7@example.com',
        password: 'Passw0rd123',
        role: ROLES.COMPANY_ADMIN,
        company: setup.companyId,
      });
      const otherLogin = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'other7@example.com', password: 'Passw0rd123' });

      await triggerTheftAlert(setup.apiKey);
      const [notification] = await waitFor(async () => {
        const docs = await Notification.find({ user: setup.adminUserId });
        return docs.length === 2 ? docs : null;
      });

      const forbidden = await request(app)
        .patch(`${base}/notifications/${notification._id}/read`)
        .set('Authorization', `Bearer ${otherLogin.body.data.accessToken}`);
      expect(forbidden.status).toBe(403);

      const res = await request(app)
        .patch(`${base}/notifications/${notification._id}/read`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.notification.readAt).not.toBeNull();
      expect(other).toBeDefined();
    });
  });

  describe('PATCH /notifications/mark-all-read', () => {
    it('marks only the caller\'s own notifications as read', async () => {
      const setup = await setupInstalledDevice('admin8@example.com', 'Fleet Eight', 'EIGHT-001', 'SN-N-008');
      const fleetManager = await User.create({
        name: 'FM',
        email: 'fm8@example.com',
        password: 'Passw0rd123',
        role: ROLES.FLEET_MANAGER,
        company: setup.companyId,
      });

      await triggerTheftAlert(setup.apiKey);
      await waitFor(async () => {
        const adminDocs = await Notification.find({ user: setup.adminUserId });
        const fmDocs = await Notification.find({ user: fleetManager._id });
        return adminDocs.length === 2 && fmDocs.length === 2 ? true : null;
      });

      const res = await request(app)
        .patch(`${base}/notifications/mark-all-read`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.modified).toBe(2);

      const fmNotifications = await Notification.find({ user: fleetManager._id });
      expect(fmNotifications.every((n) => n.readAt === null)).toBe(true);
    });
  });
});
