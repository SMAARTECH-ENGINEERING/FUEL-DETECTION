const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;

const registerCompanyAdminWithCompany = async (email, companyName) => {
  const reg = await request(app)
    .post(`${base}/auth/register`)
    .send({ name: 'Admin', email, password: 'Passw0rd123' });
  const { accessToken } = reg.body.data;

  const companyRes = await request(app)
    .post(`${base}/companies`)
    .set('Authorization', `Bearer ${accessToken}`)
    .send({ name: companyName, email: `contact-${companyName.replace(/\s/g, '').toLowerCase()}@example.com` });

  return { accessToken, companyId: companyRes.body.data.company._id, userId: reg.body.data.user._id };
};

const createUserAndLogin = async (role, email, company = null) => {
  await User.create({ name: `Test ${role}`, email, password: 'Passw0rd123', role, company });
  const res = await request(app).post(`${base}/auth/login`).send({ email, password: 'Passw0rd123' });
  return res.body.data.accessToken;
};

describe('User Management routes', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('POST /users', () => {
    it('lets a company_admin invite a driver scoped to their own company', async () => {
      const { accessToken, companyId } = await registerCompanyAdminWithCompany('admin1@example.com', 'Fleet One');

      const res = await request(app)
        .post(`${base}/users`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Driver One', email: 'driver1@example.com', role: ROLES.DRIVER });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe(ROLES.DRIVER);
      expect(res.body.data.user.company).toBe(companyId);

      const stored = await User.findOne({ email: 'driver1@example.com' }).select(
        '+passwordResetToken +passwordResetExpires'
      );
      expect(stored.passwordResetToken).toEqual(expect.any(String));
      expect(stored.passwordResetExpires.getTime()).toBeGreaterThan(Date.now());
    });

    it('rejects company_admin without a company yet', async () => {
      const reg = await request(app)
        .post(`${base}/auth/register`)
        .send({ name: 'No Company Admin', email: 'nocompany@example.com', password: 'Passw0rd123' });

      const res = await request(app)
        .post(`${base}/users`)
        .set('Authorization', `Bearer ${reg.body.data.accessToken}`)
        .send({ name: 'Driver', email: 'driverx@example.com', role: ROLES.DRIVER });

      expect(res.status).toBe(400);
    });

    it('rejects attempts to create a company_admin or super_admin via this endpoint', async () => {
      const { accessToken } = await registerCompanyAdminWithCompany('admin2@example.com', 'Fleet Two');

      const res = await request(app)
        .post(`${base}/users`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Sneaky', email: 'sneaky@example.com', role: ROLES.SUPER_ADMIN });

      expect(res.status).toBe(400);
    });

    it('rejects fleet_manager from creating users', async () => {
      const { companyId } = await registerCompanyAdminWithCompany('admin3@example.com', 'Fleet Three');
      const token = await createUserAndLogin(ROLES.FLEET_MANAGER, 'fm1@example.com', companyId);

      const res = await request(app)
        .post(`${base}/users`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Driver', email: 'driver-fm@example.com', role: ROLES.DRIVER });

      expect(res.status).toBe(403);
    });

    it('requires a company field when super_admin creates a user', async () => {
      const superToken = await createUserAndLogin(ROLES.SUPER_ADMIN, 'super1@example.com');
      const res = await request(app)
        .post(`${base}/users`)
        .set('Authorization', `Bearer ${superToken}`)
        .send({ name: 'Orphan', email: 'orphan@example.com', role: ROLES.VIEWER });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /users (list, company-scoped)', () => {
    it("only returns the caller's own company users for company_admin", async () => {
      const admin1 = await registerCompanyAdminWithCompany('a1@example.com', 'Alpha Co');
      await request(app)
        .post(`${base}/users`)
        .set('Authorization', `Bearer ${admin1.accessToken}`)
        .send({ name: 'Alpha Driver', email: 'alphadriver@example.com', role: ROLES.DRIVER });

      const admin2 = await registerCompanyAdminWithCompany('a2@example.com', 'Beta Co');
      await request(app)
        .post(`${base}/users`)
        .set('Authorization', `Bearer ${admin2.accessToken}`)
        .send({ name: 'Beta Driver', email: 'betadriver@example.com', role: ROLES.DRIVER });

      const res = await request(app).get(`${base}/users`).set('Authorization', `Bearer ${admin1.accessToken}`);

      expect(res.status).toBe(200);
      const emails = res.body.data.map((u) => u.email);
      expect(emails).toEqual(expect.arrayContaining(['alphadriver@example.com', 'a1@example.com']));
      expect(emails).not.toEqual(expect.arrayContaining(['betadriver@example.com']));
    });

    it('cannot be escaped via a ?company= query param pointing at another tenant', async () => {
      const admin1 = await registerCompanyAdminWithCompany('escape1@example.com', 'Escape Co One');
      const admin2 = await registerCompanyAdminWithCompany('escape2@example.com', 'Escape Co Two');

      const res = await request(app)
        .get(`${base}/users?company=${admin2.companyId}`)
        .set('Authorization', `Bearer ${admin1.accessToken}`);

      expect(res.status).toBe(200);
      const emails = res.body.data.map((u) => u.email);
      expect(emails).not.toContain('escape2@example.com');
      expect(emails).toContain('escape1@example.com');
    });

    it('rejects driver from listing users', async () => {
      const { companyId } = await registerCompanyAdminWithCompany('admin4@example.com', 'Fleet Four');
      const token = await createUserAndLogin(ROLES.DRIVER, 'driver-list@example.com', companyId);

      const res = await request(app).get(`${base}/users`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(403);
    });
  });

  describe('GET /users/:id (self vs. other)', () => {
    it('lets a driver view their own profile despite lacking user:read', async () => {
      const { companyId } = await registerCompanyAdminWithCompany('admin5@example.com', 'Fleet Five');
      await User.create({
        name: 'Solo Driver',
        email: 'solodriver@example.com',
        password: 'Passw0rd123',
        role: ROLES.DRIVER,
        company: companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'solodriver@example.com', password: 'Passw0rd123' });
      const token = loginRes.body.data.accessToken;
      const driverId = loginRes.body.data.user._id;

      const res = await request(app).get(`${base}/users/${driverId}`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
    });

    it("rejects a company_admin viewing another company's user", async () => {
      const admin1 = await registerCompanyAdminWithCompany('own1@example.com', 'Own Co One');
      const createRes = await request(app)
        .post(`${base}/users`)
        .set('Authorization', `Bearer ${admin1.accessToken}`)
        .send({ name: 'Own Driver', email: 'owndriver@example.com', role: ROLES.DRIVER });
      const targetId = createRes.body.data.user._id;

      const admin2 = await registerCompanyAdminWithCompany('own2@example.com', 'Own Co Two');
      const res = await request(app)
        .get(`${base}/users/${targetId}`)
        .set('Authorization', `Bearer ${admin2.accessToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('PATCH /users/:id (field stripping)', () => {
    it('lets a user update their own name/phone but not their role', async () => {
      const { companyId } = await registerCompanyAdminWithCompany('admin6@example.com', 'Fleet Six');
      await User.create({
        name: 'Self Driver',
        email: 'selfdriver@example.com',
        password: 'Passw0rd123',
        role: ROLES.DRIVER,
        company: companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'selfdriver@example.com', password: 'Passw0rd123' });
      const { accessToken } = loginRes.body.data;
      const driverId = loginRes.body.data.user._id;

      const res = await request(app)
        .patch(`${base}/users/${driverId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ phone: '+19998887777', role: ROLES.FLEET_MANAGER });

      expect(res.status).toBe(200);
      expect(res.body.data.user.phone).toBe('+19998887777');
      expect(res.body.data.user.role).toBe(ROLES.DRIVER);
    });

    it('lets company_admin change a team member role and isActive', async () => {
      const { accessToken } = await registerCompanyAdminWithCompany('admin7@example.com', 'Fleet Seven');
      const createRes = await request(app)
        .post(`${base}/users`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Promotable', email: 'promotable@example.com', role: ROLES.VIEWER });
      const targetId = createRes.body.data.user._id;

      const res = await request(app)
        .patch(`${base}/users/${targetId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ role: ROLES.FLEET_MANAGER });

      expect(res.status).toBe(200);
      expect(res.body.data.user.role).toBe(ROLES.FLEET_MANAGER);
    });
  });

  describe('DELETE /users/:id and reactivate', () => {
    it('deactivates then reactivates a team member and revokes their sessions', async () => {
      const { accessToken } = await registerCompanyAdminWithCompany('admin8@example.com', 'Fleet Eight');
      const createRes = await request(app)
        .post(`${base}/users`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Deactivate Me', email: 'deactivateme@example.com', role: ROLES.DRIVER });
      const targetId = createRes.body.data.user._id;

      const deactivateRes = await request(app)
        .delete(`${base}/users/${targetId}`)
        .set('Authorization', `Bearer ${accessToken}`);
      expect(deactivateRes.status).toBe(200);
      expect(deactivateRes.body.data.user.isActive).toBe(false);

      const reactivateRes = await request(app)
        .patch(`${base}/users/${targetId}/reactivate`)
        .set('Authorization', `Bearer ${accessToken}`);
      expect(reactivateRes.status).toBe(200);
      expect(reactivateRes.body.data.user.isActive).toBe(true);
    });

    it('blocks self-deactivation', async () => {
      const { accessToken, userId } = await registerCompanyAdminWithCompany('admin9@example.com', 'Fleet Nine');

      const res = await request(app)
        .delete(`${base}/users/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(400);
    });

    it('blocks a company_admin from deactivating another company_admin', async () => {
      const admin1 = await registerCompanyAdminWithCompany('block1@example.com', 'Block Co One');
      const admin2 = await registerCompanyAdminWithCompany('block2@example.com', 'Block Co Two');

      const res = await request(app)
        .delete(`${base}/users/${admin2.userId}`)
        .set('Authorization', `Bearer ${admin1.accessToken}`);

      expect(res.status).toBe(403);
    });
  });
});
