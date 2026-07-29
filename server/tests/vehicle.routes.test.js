const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Driver = require('../src/models/driver.model');
const Vehicle = require('../src/models/vehicle.model');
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

const createDriverProfile = async (accessToken, driverEmail, licenseNumber) => {
  const driverUserRes = await request(app)
    .post(`${base}/users`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ name: 'Driver User', email: driverEmail, role: ROLES.DRIVER });
  const driverUserId = driverUserRes.body.data.user._id;

  const driverRes = await request(app)
    .post(`${base}/drivers`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ userId: driverUserId, licenseNumber, licenseExpiry: '2030-01-01' });

  return driverRes.body.data.driver._id;
};

const vehiclePayload = (overrides = {}) => ({
  registrationNumber: 'ABC-1234',
  make: 'Ford',
  model: 'Transit',
  year: 2022,
  fuelType: 'diesel',
  fuelTankCapacity: 80,
  ...overrides,
});

describe('Vehicle Management routes', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Driver.deleteMany({});
    await Vehicle.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('POST /vehicles', () => {
    it('creates a vehicle scoped to the caller company', async () => {
      const { accessToken, companyId } = await setupCompany('admin1@example.com', 'Fleet One');

      const res = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(vehiclePayload());

      expect(res.status).toBe(201);
      expect(res.body.data.vehicle.registrationNumber).toBe('ABC-1234');
      expect(res.body.data.vehicle.company).toBe(companyId);
      expect(res.body.data.vehicle.status).toBe('active');
    });

    it('normalizes registrationNumber to uppercase and rejects duplicates', async () => {
      const { accessToken } = await setupCompany('admin2@example.com', 'Fleet Two');
      await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'xyz-9999' }));

      const dup = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'XYZ-9999' }));

      expect(dup.status).toBe(409);
    });

    it('rejects an invalid VIN format', async () => {
      const { accessToken } = await setupCompany('admin3@example.com', 'Fleet Three');
      const res = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'VIN-TEST', vin: 'TOO-SHORT' }));

      expect(res.status).toBe(400);
    });

    it('rejects driver role from creating vehicles despite having vehicle:read', async () => {
      const { companyId } = await setupCompany('admin4@example.com', 'Fleet Four');
      await User.create({ name: 'D', email: 'driver4@example.com', password: 'Passw0rd123', role: ROLES.DRIVER, company: companyId });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'driver4@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'DRV-0001' }));

      expect(res.status).toBe(403);
    });
  });

  describe('GET /vehicles (driver has read access)', () => {
    it('lets a driver-role user list company vehicles', async () => {
      const { accessToken, companyId } = await setupCompany('admin5@example.com', 'Fleet Five');
      await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'FIVE-001' }));

      await User.create({ name: 'D', email: 'driver5@example.com', password: 'Passw0rd123', role: ROLES.DRIVER, company: companyId });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'driver5@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .get(`${base}/vehicles`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });

    it('rejects viewer role (no vehicle:read in the matrix)', async () => {
      const { companyId } = await setupCompany('admin6@example.com', 'Fleet Six');
      await User.create({ name: 'V', email: 'viewer6@example.com', password: 'Passw0rd123', role: ROLES.VIEWER, company: companyId });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'viewer6@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .get(`${base}/vehicles`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);

      expect(res.status).toBe(403);
    });

    it("only returns the caller's own company vehicles", async () => {
      const setup1 = await setupCompany('admin7@example.com', 'Fleet Seven');
      await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${setup1.accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'SEVEN-001' }));

      const setup2 = await setupCompany('admin8@example.com', 'Fleet Eight');
      await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${setup2.accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'EIGHT-001' }));

      const res = await request(app)
        .get(`${base}/vehicles`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);

      const plates = res.body.data.map((v) => v.registrationNumber);
      expect(plates).toEqual(['SEVEN-001']);
    });
  });

  describe('PATCH /vehicles/:id', () => {
    it('updates operational fields but rejects setting status to retired', async () => {
      const { accessToken } = await setupCompany('admin9@example.com', 'Fleet Nine');
      const createRes = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'NINE-001' }));
      const vehicleId = createRes.body.data.vehicle._id;

      const res = await request(app)
        .patch(`${base}/vehicles/${vehicleId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ color: 'blue', status: 'maintenance' });

      expect(res.status).toBe(200);
      expect(res.body.data.vehicle.color).toBe('blue');
      expect(res.body.data.vehicle.status).toBe('maintenance');

      const retireAttempt = await request(app)
        .patch(`${base}/vehicles/${vehicleId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 'retired' });

      expect(retireAttempt.status).toBe(400);
    });
  });

  describe('DELETE /vehicles/:id (retire) and reactivate', () => {
    it('retires then reactivates a vehicle', async () => {
      const { accessToken } = await setupCompany('admin10@example.com', 'Fleet Ten');
      const createRes = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'TEN-001' }));
      const vehicleId = createRes.body.data.vehicle._id;

      const retireRes = await request(app)
        .delete(`${base}/vehicles/${vehicleId}`)
        .set('Authorization', `Bearer ${accessToken}`);
      expect(retireRes.status).toBe(200);
      expect(retireRes.body.data.vehicle.status).toBe('retired');

      const reactivateRes = await request(app)
        .patch(`${base}/vehicles/${vehicleId}/reactivate`)
        .set('Authorization', `Bearer ${accessToken}`);
      expect(reactivateRes.status).toBe(200);
      expect(reactivateRes.body.data.vehicle.status).toBe('active');
    });
  });

  describe('Driver assignment (both sides stay in sync)', () => {
    it('assigns a driver to a vehicle and updates both documents', async () => {
      const { accessToken } = await setupCompany('admin11@example.com', 'Fleet Eleven');
      const vehicleRes = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'ELEVEN-001' }));
      const vehicleId = vehicleRes.body.data.vehicle._id;
      const driverId = await createDriverProfile(accessToken, 'driver11@example.com', 'LIC-ELEVEN');

      const assignRes = await request(app)
        .post(`${base}/vehicles/${vehicleId}/assign-driver`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ driverId });

      expect(assignRes.status).toBe(200);
      expect(assignRes.body.data.vehicle.assignedDriver).toBe(driverId);

      const driverDoc = await Driver.findById(driverId);
      expect(driverDoc.assignedVehicle.toString()).toBe(vehicleId);
    });

    it('rejects assigning a driver who is already assigned to another vehicle', async () => {
      const { accessToken } = await setupCompany('admin12@example.com', 'Fleet Twelve');
      const vehicle1Res = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'TWELVE-001' }));
      const vehicle2Res = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'TWELVE-002' }));
      const driverId = await createDriverProfile(accessToken, 'driver12@example.com', 'LIC-TWELVE');

      await request(app)
        .post(`${base}/vehicles/${vehicle1Res.body.data.vehicle._id}/assign-driver`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ driverId });

      const secondAssign = await request(app)
        .post(`${base}/vehicles/${vehicle2Res.body.data.vehicle._id}/assign-driver`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ driverId });

      expect(secondAssign.status).toBe(409);
    });

    it('rejects assigning to a vehicle that already has a driver', async () => {
      const { accessToken } = await setupCompany('admin13@example.com', 'Fleet Thirteen');
      const vehicleRes = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'THIRTEEN-001' }));
      const vehicleId = vehicleRes.body.data.vehicle._id;
      const driver1Id = await createDriverProfile(accessToken, 'driver13a@example.com', 'LIC-13A');
      const driver2Id = await createDriverProfile(accessToken, 'driver13b@example.com', 'LIC-13B');

      await request(app)
        .post(`${base}/vehicles/${vehicleId}/assign-driver`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ driverId: driver1Id });

      const res = await request(app)
        .post(`${base}/vehicles/${vehicleId}/assign-driver`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ driverId: driver2Id });

      expect(res.status).toBe(409);
    });

    it('unassigns a driver and clears both sides', async () => {
      const { accessToken } = await setupCompany('admin14@example.com', 'Fleet Fourteen');
      const vehicleRes = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(vehiclePayload({ registrationNumber: 'FOURTEEN-001' }));
      const vehicleId = vehicleRes.body.data.vehicle._id;
      const driverId = await createDriverProfile(accessToken, 'driver14@example.com', 'LIC-FOURTEEN');

      await request(app)
        .post(`${base}/vehicles/${vehicleId}/assign-driver`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ driverId });

      const unassignRes = await request(app)
        .post(`${base}/vehicles/${vehicleId}/unassign-driver`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(unassignRes.status).toBe(200);
      expect(unassignRes.body.data.vehicle.assignedDriver).toBeNull();

      const driverDoc = await Driver.findById(driverId);
      expect(driverDoc.assignedVehicle).toBeNull();
    });
  });
});
