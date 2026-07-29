const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Vehicle = require('../src/models/vehicle.model');
const Device = require('../src/models/device.model');
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;

const setupCompany = async (adminEmail, companyName) => {
  const reg = await request(app)
    .post(`${base}/auth/register`)
    .send({ name: 'Admin', email: adminEmail, password: 'Passw0rd123' });
  const { accessToken } = reg.body.data;

  const companyRes = await request(app)
    .post(`${base}/companies`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ name: companyName, email: `contact-${companyName.replace(/\s/g, '').toLowerCase()}@example.com` });

  return { accessToken, companyId: companyRes.body.data.company._id };
};

const createVehicle = async (accessToken, registrationNumber) => {
  const res = await request(app)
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
  return res.body.data.vehicle._id;
};

const devicePayload = (overrides = {}) => ({
  deviceType: 'combined',
  serialNumber: 'SN-0001',
  ...overrides,
});

describe('IoT Device Management routes', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Vehicle.deleteMany({});
    await Device.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('POST /devices', () => {
    it('registers a device scoped to the caller company', async () => {
      const { accessToken, companyId } = await setupCompany('admin1@example.com', 'Fleet One');

      const res = await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(devicePayload());

      expect(res.status).toBe(201);
      expect(res.body.data.device.serialNumber).toBe('SN-0001');
      expect(res.body.data.device.company).toBe(companyId);
      expect(res.body.data.device.vehicle).toBeNull();
      expect(res.body.data.device.status).toBe('active');
    });

    it('allows creating a second device without imei (partial index does not collide on null)', async () => {
      const { accessToken } = await setupCompany('admin2@example.com', 'Fleet Two');
      await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(devicePayload({ serialNumber: 'SN-0002-A' }));

      const res = await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(devicePayload({ serialNumber: 'SN-0002-B' }));

      expect(res.status).toBe(201);
    });

    it('rejects a duplicate serial number', async () => {
      const { accessToken } = await setupCompany('admin3@example.com', 'Fleet Three');
      await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(devicePayload({ serialNumber: 'SN-DUP' }));

      const res = await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(devicePayload({ serialNumber: 'SN-DUP' }));

      expect(res.status).toBe(409);
    });

    it('rejects an invalid IMEI format', async () => {
      const { accessToken } = await setupCompany('admin4@example.com', 'Fleet Four');
      const res = await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(devicePayload({ serialNumber: 'SN-IMEI', imei: '12345' }));

      expect(res.status).toBe(400);
    });

    it('rejects fleet_manager from creating devices (read-only per matrix)', async () => {
      const { companyId } = await setupCompany('admin5@example.com', 'Fleet Five');
      await User.create({
        name: 'FM',
        email: 'fm5@example.com',
        password: 'Passw0rd123',
        role: ROLES.FLEET_MANAGER,
        company: companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'fm5@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`)
        .send(devicePayload({ serialNumber: 'SN-FM' }));

      expect(res.status).toBe(403);
    });

    it('lets fleet_manager list and view devices (read-only)', async () => {
      const { accessToken, companyId } = await setupCompany('admin6@example.com', 'Fleet Six');
      await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(devicePayload({ serialNumber: 'SN-FM-READ' }));

      await User.create({
        name: 'FM',
        email: 'fm6@example.com',
        password: 'Passw0rd123',
        role: ROLES.FLEET_MANAGER,
        company: companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'fm6@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .get(`${base}/devices`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });
  });

  describe("company scoping on list", () => {
    it("only returns the caller's own company devices", async () => {
      const setup1 = await setupCompany('admin7@example.com', 'Fleet Seven');
      await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${setup1.accessToken}`)
        .send(devicePayload({ serialNumber: 'SEVEN-001' }));

      const setup2 = await setupCompany('admin8@example.com', 'Fleet Eight');
      await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${setup2.accessToken}`)
        .send(devicePayload({ serialNumber: 'EIGHT-001' }));

      const res = await request(app)
        .get(`${base}/devices`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);

      const serials = res.body.data.map((d) => d.serialNumber);
      expect(serials).toEqual(['SEVEN-001']);
    });
  });

  describe('PATCH /devices/:id', () => {
    it('updates editable fields but rejects setting status to decommissioned', async () => {
      const { accessToken } = await setupCompany('admin9@example.com', 'Fleet Nine');
      const createRes = await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(devicePayload({ serialNumber: 'NINE-001' }));
      const deviceId = createRes.body.data.device._id;

      const res = await request(app)
        .patch(`${base}/devices/${deviceId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 'faulty', firmwareVersion: '2.1.0' });

      expect(res.status).toBe(200);
      expect(res.body.data.device.status).toBe('faulty');
      expect(res.body.data.device.firmwareVersion).toBe('2.1.0');

      const decommissionAttempt = await request(app)
        .patch(`${base}/devices/${deviceId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 'decommissioned' });

      expect(decommissionAttempt.status).toBe(400);
    });
  });

  describe('DELETE /devices/:id (decommission) and reactivate', () => {
    it('decommissions then reactivates a device', async () => {
      const { accessToken } = await setupCompany('admin10@example.com', 'Fleet Ten');
      const createRes = await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(devicePayload({ serialNumber: 'TEN-001' }));
      const deviceId = createRes.body.data.device._id;

      const decommissionRes = await request(app)
        .delete(`${base}/devices/${deviceId}`)
        .set('Authorization', `Bearer ${accessToken}`);
      expect(decommissionRes.status).toBe(200);
      expect(decommissionRes.body.data.device.status).toBe('decommissioned');

      const reactivateRes = await request(app)
        .patch(`${base}/devices/${deviceId}/reactivate`)
        .set('Authorization', `Bearer ${accessToken}`);
      expect(reactivateRes.status).toBe(200);
      expect(reactivateRes.body.data.device.status).toBe('active');
    });
  });

  describe('install / uninstall', () => {
    it('installs a device into a vehicle in the same company', async () => {
      const { accessToken } = await setupCompany('admin11@example.com', 'Fleet Eleven');
      const vehicleId = await createVehicle(accessToken, 'ELEVEN-001');
      const createRes = await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(devicePayload({ serialNumber: 'ELEVEN-DEV' }));
      const deviceId = createRes.body.data.device._id;

      const res = await request(app)
        .post(`${base}/devices/${deviceId}/install`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ vehicleId });

      expect(res.status).toBe(200);
      expect(res.body.data.device.vehicle).toBe(vehicleId);
      expect(res.body.data.device.installedAt).not.toBeNull();
    });

    it('allows a vehicle to have multiple devices installed', async () => {
      const { accessToken } = await setupCompany('admin12@example.com', 'Fleet Twelve');
      const vehicleId = await createVehicle(accessToken, 'TWELVE-001');

      const dev1 = (
        await request(app)
          .post(`${base}/devices`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send(devicePayload({ serialNumber: 'TWELVE-DEV-1', deviceType: 'gps_tracker' }))
      ).body.data.device._id;
      const dev2 = (
        await request(app)
          .post(`${base}/devices`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send(devicePayload({ serialNumber: 'TWELVE-DEV-2', deviceType: 'fuel_sensor' }))
      ).body.data.device._id;

      const res1 = await request(app)
        .post(`${base}/devices/${dev1}/install`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ vehicleId });
      const res2 = await request(app)
        .post(`${base}/devices/${dev2}/install`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ vehicleId });

      expect(res1.status).toBe(200);
      expect(res2.status).toBe(200);
    });

    it('rejects installing an already-installed device without uninstalling first', async () => {
      const { accessToken } = await setupCompany('admin13@example.com', 'Fleet Thirteen');
      const vehicle1Id = await createVehicle(accessToken, 'THIRTEEN-001');
      const vehicle2Id = await createVehicle(accessToken, 'THIRTEEN-002');
      const deviceId = (
        await request(app)
          .post(`${base}/devices`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send(devicePayload({ serialNumber: 'THIRTEEN-DEV' }))
      ).body.data.device._id;

      await request(app)
        .post(`${base}/devices/${deviceId}/install`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ vehicleId: vehicle1Id });

      const res = await request(app)
        .post(`${base}/devices/${deviceId}/install`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ vehicleId: vehicle2Id });

      expect(res.status).toBe(409);
    });

    it("rejects installing into another company's vehicle", async () => {
      const setup1 = await setupCompany('admin14@example.com', 'Fleet Fourteen');
      const setup2 = await setupCompany('admin15@example.com', 'Fleet Fifteen');
      const otherVehicleId = await createVehicle(setup2.accessToken, 'FIFTEEN-001');

      const deviceId = (
        await request(app)
          .post(`${base}/devices`)
          .set('Authorization', `Bearer ${setup1.accessToken}`)
          .send(devicePayload({ serialNumber: 'FOURTEEN-DEV' }))
      ).body.data.device._id;

      const res = await request(app)
        .post(`${base}/devices/${deviceId}/install`)
        .set('Authorization', `Bearer ${setup1.accessToken}`)
        .send({ vehicleId: otherVehicleId });

      expect(res.status).toBe(403);
    });

    it('uninstalls a device, clearing vehicle and installedAt', async () => {
      const { accessToken } = await setupCompany('admin16@example.com', 'Fleet Sixteen');
      const vehicleId = await createVehicle(accessToken, 'SIXTEEN-001');
      const deviceId = (
        await request(app)
          .post(`${base}/devices`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send(devicePayload({ serialNumber: 'SIXTEEN-DEV' }))
      ).body.data.device._id;

      await request(app)
        .post(`${base}/devices/${deviceId}/install`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ vehicleId });

      const res = await request(app)
        .post(`${base}/devices/${deviceId}/uninstall`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.device.vehicle).toBeNull();
      expect(res.body.data.device.installedAt).toBeNull();
    });
  });

  describe('POST /devices/:id/api-key', () => {
    it('generates an API key and stores only its hash', async () => {
      const { accessToken } = await setupCompany('admin17@example.com', 'Fleet Seventeen');
      const deviceId = (
        await request(app)
          .post(`${base}/devices`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send(devicePayload({ serialNumber: 'SEVENTEEN-DEV' }))
      ).body.data.device._id;

      const res = await request(app)
        .post(`${base}/devices/${deviceId}/api-key`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.apiKey).toEqual(expect.any(String));
      expect(res.body.data.apiKey.length).toBeGreaterThanOrEqual(32);

      const stored = await Device.findById(deviceId).select('+apiKeyHash');
      expect(stored.apiKeyHash).not.toBe(res.body.data.apiKey);
      expect(stored.apiKeyHash).toEqual(expect.any(String));
    });

    it('rejects fleet_manager from generating an API key (read-only per matrix)', async () => {
      const { accessToken, companyId } = await setupCompany('admin18@example.com', 'Fleet Eighteen');
      const deviceId = (
        await request(app)
          .post(`${base}/devices`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send(devicePayload({ serialNumber: 'EIGHTEEN-DEV' }))
      ).body.data.device._id;

      await User.create({
        name: 'FM',
        email: 'fm18@example.com',
        password: 'Passw0rd123',
        role: ROLES.FLEET_MANAGER,
        company: companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'fm18@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .post(`${base}/devices/${deviceId}/api-key`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);

      expect(res.status).toBe(403);
    });
  });
});
