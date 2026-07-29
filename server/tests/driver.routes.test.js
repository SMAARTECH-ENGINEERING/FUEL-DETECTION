const request = require('supertest');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Driver = require('../src/models/driver.model');
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;

const setupCompanyWithDriver = async (adminEmail, companyName, driverEmail) => {
  const reg = await request(app)
    .post(`${base}/auth/register`)
    .send({ name: 'Admin', email: adminEmail, password: 'Passw0rd123' });
  const { accessToken } = reg.body.data;

  const companyRes = await request(app)
    .post(`${base}/companies`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ name: companyName, email: `contact-${companyName.replace(/\s/g, '').toLowerCase()}@example.com` });
  const companyId = companyRes.body.data.company._id;

  const driverUserRes = await request(app)
    .post(`${base}/users`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ name: 'Driver User', email: driverEmail, role: ROLES.DRIVER });
  const driverUserId = driverUserRes.body.data.user._id;

  return { accessToken, companyId, driverUserId };
};

describe('Driver Management routes', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Driver.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    const testUploadsDir = path.join(process.cwd(), 'uploads', 'drivers');
    if (fs.existsSync(testUploadsDir)) {
      fs.readdirSync(testUploadsDir).forEach((f) => fs.unlinkSync(path.join(testUploadsDir, f)));
    }
  });

  describe('POST /drivers', () => {
    it('creates a driver profile for an existing driver-role user in the same company', async () => {
      const { accessToken, companyId, driverUserId } = await setupCompanyWithDriver(
        'admin1@example.com',
        'Fleet One',
        'driver1@example.com'
      );

      const res = await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ userId: driverUserId, licenseNumber: 'LIC-0001', licenseExpiry: '2030-01-01' });

      expect(res.status).toBe(201);
      expect(res.body.data.driver.licenseNumber).toBe('LIC-0001');
      expect(res.body.data.driver.company).toBe(companyId);
      expect(res.body.data.driver.status).toBe('active');
    });

    it('rejects creating a profile for a user without the driver role', async () => {
      const { accessToken, userId: adminUserId } = await (async () => {
        const reg = await request(app)
          .post(`${base}/auth/register`)
          .send({ name: 'Admin2', email: 'admin2@example.com', password: 'Passw0rd123' });
        return { accessToken: reg.body.data.accessToken, userId: reg.body.data.user._id };
      })();
      await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Fleet Two', email: 'contact2@example.com' });

      const res = await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ userId: adminUserId, licenseNumber: 'LIC-0002', licenseExpiry: '2030-01-01' });

      expect(res.status).toBe(400);
    });

    it('rejects a duplicate driver profile for the same user', async () => {
      const { accessToken, driverUserId } = await setupCompanyWithDriver(
        'admin3@example.com',
        'Fleet Three',
        'driver3@example.com'
      );
      await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ userId: driverUserId, licenseNumber: 'LIC-0003', licenseExpiry: '2030-01-01' });

      const res = await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ userId: driverUserId, licenseNumber: 'LIC-0003-B', licenseExpiry: '2031-01-01' });

      expect(res.status).toBe(409);
    });

    it("rejects a company_admin creating a profile for another company's user", async () => {
      const setup1 = await setupCompanyWithDriver('admin4@example.com', 'Fleet Four', 'driver4@example.com');
      const setup2 = await setupCompanyWithDriver('admin5@example.com', 'Fleet Five', 'driver5@example.com');

      const res = await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${setup1.accessToken}`)
        .send({ userId: setup2.driverUserId, licenseNumber: 'LIC-0004', licenseExpiry: '2030-01-01' });

      expect(res.status).toBe(403);
    });

    it('rejects viewer role from creating a driver profile', async () => {
      const { companyId } = await setupCompanyWithDriver('admin6@example.com', 'Fleet Six', 'driver6@example.com');
      await User.create({
        name: 'Viewer',
        email: 'viewer1@example.com',
        password: 'Passw0rd123',
        role: ROLES.VIEWER,
        company: companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'viewer1@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`)
        .send({ userId: 'irrelevant', licenseNumber: 'LIC-000X', licenseExpiry: '2030-01-01' });

      expect(res.status).toBe(403);
    });
  });

  describe('GET /drivers/:id (self vs. other)', () => {
    it('lets the driver view their own profile despite lacking driver:read', async () => {
      const { accessToken, driverUserId } = await setupCompanyWithDriver(
        'admin7@example.com',
        'Fleet Seven',
        'driver7@example.com'
      );
      const createRes = await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ userId: driverUserId, licenseNumber: 'LIC-0007', licenseExpiry: '2030-01-01' });
      const driverProfileId = createRes.body.data.driver._id;

      // the invited driver's real password is a random, unknown token (Module 5's
      // invite flow) — set a known one directly via the model to simulate them
      // having completed the "set your password" step, then log in normally.
      const driverDoc = await User.findOne({ email: 'driver7@example.com' }).select('+password');
      driverDoc.password = 'Passw0rd123';
      await driverDoc.save();

      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'driver7@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .get(`${base}/drivers/${driverProfileId}`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.driver._id).toBe(driverProfileId);
    });

    it("rejects a company_admin viewing another company's driver", async () => {
      const setup1 = await setupCompanyWithDriver('admin8@example.com', 'Fleet Eight', 'driver8@example.com');
      const createRes = await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${setup1.accessToken}`)
        .send({ userId: setup1.driverUserId, licenseNumber: 'LIC-0008', licenseExpiry: '2030-01-01' });
      const driverProfileId = createRes.body.data.driver._id;

      const setup2 = await setupCompanyWithDriver('admin9@example.com', 'Fleet Nine', 'driver9@example.com');

      const res = await request(app)
        .get(`${base}/drivers/${driverProfileId}`)
        .set('Authorization', `Bearer ${setup2.accessToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('PATCH /drivers/:id (admin-only, no self-edit)', () => {
    it('lets company_admin update license info', async () => {
      const { accessToken, driverUserId } = await setupCompanyWithDriver(
        'admin10@example.com',
        'Fleet Ten',
        'driver10@example.com'
      );
      const createRes = await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ userId: driverUserId, licenseNumber: 'LIC-0010', licenseExpiry: '2030-01-01' });
      const driverProfileId = createRes.body.data.driver._id;

      const res = await request(app)
        .patch(`${base}/drivers/${driverProfileId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ licenseClass: 'CDL-A' });

      expect(res.status).toBe(200);
      expect(res.body.data.driver.licenseClass).toBe('CDL-A');
    });
  });

  describe('DELETE /drivers/:id (terminate) and reactivate', () => {
    it('terminates then reactivates a driver profile', async () => {
      const { accessToken, driverUserId } = await setupCompanyWithDriver(
        'admin11@example.com',
        'Fleet Eleven',
        'driver11@example.com'
      );
      const createRes = await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ userId: driverUserId, licenseNumber: 'LIC-0011', licenseExpiry: '2030-01-01' });
      const driverProfileId = createRes.body.data.driver._id;

      const terminateRes = await request(app)
        .delete(`${base}/drivers/${driverProfileId}`)
        .set('Authorization', `Bearer ${accessToken}`);
      expect(terminateRes.status).toBe(200);
      expect(terminateRes.body.data.driver.status).toBe('terminated');

      const reactivateRes = await request(app)
        .patch(`${base}/drivers/${driverProfileId}/reactivate`)
        .set('Authorization', `Bearer ${accessToken}`);
      expect(reactivateRes.status).toBe(200);
      expect(reactivateRes.body.data.driver.status).toBe('active');
    });
  });

  describe('POST /drivers/:id/photo', () => {
    it('uploads a photo and rejects non-image files', async () => {
      const { accessToken, driverUserId } = await setupCompanyWithDriver(
        'admin12@example.com',
        'Fleet Twelve',
        'driver12@example.com'
      );
      const createRes = await request(app)
        .post(`${base}/drivers`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ userId: driverUserId, licenseNumber: 'LIC-0012', licenseExpiry: '2030-01-01' });
      const driverProfileId = createRes.body.data.driver._id;

      const imageBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xdb, 0x00, 0x43, 0x00]);
      const res = await request(app)
        .post(`${base}/drivers/${driverProfileId}/photo`)
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('photo', imageBuffer, { filename: 'photo.jpg', contentType: 'image/jpeg' });

      expect(res.status).toBe(200);
      expect(res.body.data.driver.photoUrl).toMatch(/^\/uploads\/drivers\//);

      const badRes = await request(app)
        .post(`${base}/drivers/${driverProfileId}/photo`)
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('photo', Buffer.from('not an image'), { filename: 'notes.txt', contentType: 'text/plain' });

      expect(badRes.status).toBe(400);
    });
  });
});
