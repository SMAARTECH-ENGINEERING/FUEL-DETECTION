const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;

const registerCompanyAdmin = async (email = 'admin@example.com') => {
  const res = await request(app)
    .post(`${base}/auth/register`)
    .send({ name: 'Admin', email, password: 'Passw0rd123' });
  return res.body.data;
};

const createUserAndLogin = async (role, email) => {
  await User.create({ name: `Test ${role}`, email, password: 'Passw0rd123', role });
  const res = await request(app).post(`${base}/auth/login`).send({ email, password: 'Passw0rd123' });
  return res.body.data.accessToken;
};

describe('Company Management routes', () => {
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

  describe('POST /companies', () => {
    it('lets a company_admin create their company exactly once', async () => {
      const { accessToken } = await registerCompanyAdmin();

      const res = await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Acme Logistics', email: 'contact@acme.com' });

      expect(res.status).toBe(201);
      expect(res.body.data.company.name).toBe('Acme Logistics');
      expect(res.body.data.user.company).toBe(res.body.data.company._id);

      const second = await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Another Co', email: 'contact@another.com' });

      expect(second.status).toBe(409);
    });

    it('rejects non company_admin roles', async () => {
      const token = await createUserAndLogin(ROLES.DRIVER, 'driver@example.com');
      const res = await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Acme', email: 'a@a.com' });

      expect(res.status).toBe(403);
    });

    it('rejects a duplicate company name', async () => {
      const admin1 = await registerCompanyAdmin('admin1@example.com');
      await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${admin1.accessToken}`)
        .send({ name: 'Duplicate Co', email: 'dup1@example.com' });

      const admin2 = await registerCompanyAdmin('admin2@example.com');
      const res = await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${admin2.accessToken}`)
        .send({ name: 'Duplicate Co', email: 'dup2@example.com' });

      expect(res.status).toBe(409);
    });
  });

  describe('GET /companies (list)', () => {
    it('allows super_admin and supports pagination/search', async () => {
      const admin1 = await registerCompanyAdmin('a1@example.com');
      await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${admin1.accessToken}`)
        .send({ name: 'Northwind Freight', email: 'nw@example.com' });

      const admin2 = await registerCompanyAdmin('a2@example.com');
      await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${admin2.accessToken}`)
        .send({ name: 'Southbay Transport', email: 'sb@example.com' });

      const superToken = await createUserAndLogin(ROLES.SUPER_ADMIN, 'super@example.com');

      const listRes = await request(app)
        .get(`${base}/companies?limit=1&page=1`)
        .set('Authorization', `Bearer ${superToken}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data).toHaveLength(1);
      expect(listRes.body.meta.total).toBe(2);
      expect(listRes.body.meta.totalPages).toBe(2);

      const searchRes = await request(app)
        .get(`${base}/companies?search=Northwind`)
        .set('Authorization', `Bearer ${superToken}`);

      expect(searchRes.status).toBe(200);
      expect(searchRes.body.data).toHaveLength(1);
      expect(searchRes.body.data[0].name).toBe('Northwind Freight');
    });

    it('rejects company_admin from listing all companies', async () => {
      const { accessToken } = await registerCompanyAdmin();
      const res = await request(app).get(`${base}/companies`).set('Authorization', `Bearer ${accessToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('GET /companies/:id (ownership)', () => {
    it('lets a company_admin view their own company', async () => {
      const { accessToken } = await registerCompanyAdmin();
      const createRes = await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Own Co', email: 'own@example.com' });

      const companyId = createRes.body.data.company._id;
      const res = await request(app)
        .get(`${base}/companies/${companyId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.company._id).toBe(companyId);
    });

    it("rejects a company_admin viewing another company's profile", async () => {
      const admin1 = await registerCompanyAdmin('owner@example.com');
      const createRes = await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${admin1.accessToken}`)
        .send({ name: 'Owner Co', email: 'owner-co@example.com' });
      const companyId = createRes.body.data.company._id;

      const admin2 = await registerCompanyAdmin('outsider@example.com');
      const res = await request(app)
        .get(`${base}/companies/${companyId}`)
        .set('Authorization', `Bearer ${admin2.accessToken}`);

      expect(res.status).toBe(403);
    });

    it('returns 404 for a well-formed but non-existent id', async () => {
      const superToken = await createUserAndLogin(ROLES.SUPER_ADMIN, 'super2@example.com');
      const fakeId = new mongoose.Types.ObjectId().toString();
      const res = await request(app)
        .get(`${base}/companies/${fakeId}`)
        .set('Authorization', `Bearer ${superToken}`);
      expect(res.status).toBe(404);
    });

    it('returns 400 for a malformed id', async () => {
      const superToken = await createUserAndLogin(ROLES.SUPER_ADMIN, 'super3@example.com');
      const res = await request(app)
        .get(`${base}/companies/not-a-valid-id`)
        .set('Authorization', `Bearer ${superToken}`);
      expect(res.status).toBe(400);
    });
  });

  describe('PATCH /companies/:id (update + field stripping)', () => {
    it('lets company_admin update their own company but strips isActive/subscriptionPlan', async () => {
      const { accessToken } = await registerCompanyAdmin();
      const createRes = await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Editable Co', email: 'edit@example.com' });
      const companyId = createRes.body.data.company._id;

      const res = await request(app)
        .patch(`${base}/companies/${companyId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ industry: 'Logistics', isActive: false, subscriptionPlan: 'enterprise' });

      expect(res.status).toBe(200);
      expect(res.body.data.company.industry).toBe('Logistics');
      expect(res.body.data.company.isActive).toBe(true);
      expect(res.body.data.company.subscriptionPlan).toBe('trial');
    });
  });

  describe('DELETE /companies/:id and reactivate', () => {
    it('lets super_admin deactivate then reactivate a company', async () => {
      const { accessToken } = await registerCompanyAdmin();
      const createRes = await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Lifecycle Co', email: 'lifecycle@example.com' });
      const companyId = createRes.body.data.company._id;

      const superToken = await createUserAndLogin(ROLES.SUPER_ADMIN, 'super4@example.com');

      const deactivateRes = await request(app)
        .delete(`${base}/companies/${companyId}`)
        .set('Authorization', `Bearer ${superToken}`);
      expect(deactivateRes.status).toBe(200);
      expect(deactivateRes.body.data.company.isActive).toBe(false);

      const reactivateRes = await request(app)
        .patch(`${base}/companies/${companyId}/reactivate`)
        .set('Authorization', `Bearer ${superToken}`);
      expect(reactivateRes.status).toBe(200);
      expect(reactivateRes.body.data.company.isActive).toBe(true);
    });

    it('rejects company_admin from deactivating a company', async () => {
      const { accessToken } = await registerCompanyAdmin();
      const createRes = await request(app)
        .post(`${base}/companies`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Protected Co', email: 'protected@example.com' });
      const companyId = createRes.body.data.company._id;

      const res = await request(app)
        .delete(`${base}/companies/${companyId}`)
        .set('Authorization', `Bearer ${accessToken}`);
      expect(res.status).toBe(403);
    });
  });
});
