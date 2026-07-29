const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;

const createUserAndLogin = async (role) => {
  const email = `${role}@example.com`;
  await User.create({ name: `Test ${role}`, email, password: 'Passw0rd123', role });
  const res = await request(app).post(`${base}/auth/login`).send({ email, password: 'Passw0rd123' });
  return res.body.data.accessToken;
};

describe('Roles & Permissions routes', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('GET /roles', () => {
    it('allows company_admin', async () => {
      const token = await createUserAndLogin(ROLES.COMPANY_ADMIN);
      const res = await request(app).get(`${base}/roles`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toEqual(
        expect.arrayContaining([expect.objectContaining({ role: ROLES.SUPER_ADMIN })])
      );
    });

    it('rejects driver', async () => {
      const token = await createUserAndLogin(ROLES.DRIVER);
      const res = await request(app).get(`${base}/roles`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(403);
    });

    it('rejects unauthenticated requests', async () => {
      const res = await request(app).get(`${base}/roles`);
      expect(res.status).toBe(401);
    });
  });

  describe('GET /roles/me/permissions', () => {
    it('returns the resolved permissions for the caller role', async () => {
      const token = await createUserAndLogin(ROLES.FLEET_MANAGER);
      const res = await request(app)
        .get(`${base}/roles/me/permissions`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe(ROLES.FLEET_MANAGER);
      expect(res.body.data.permissions).toEqual(expect.arrayContaining(['vehicle:manage']));
    });
  });
});
