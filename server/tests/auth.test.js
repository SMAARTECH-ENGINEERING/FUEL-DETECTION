const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const RefreshToken = require('../src/models/refreshToken.model');

const base = env.apiPrefix;

const testUser = {
  name: 'Jane Doe',
  email: 'jane.doe@example.com',
  password: 'Passw0rd123',
};

describe('Auth module', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await RefreshToken.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('POST /auth/register', () => {
    it('creates an account and returns an access token + refresh cookie', async () => {
      const res = await request(app).post(`${base}/auth/register`).send(testUser);

      expect(res.status).toBe(201);
      expect(res.body.data.user.email).toBe(testUser.email);
      expect(res.body.data.user).not.toHaveProperty('password');
      expect(res.body.data.accessToken).toEqual(expect.any(String));
      expect(res.headers['set-cookie'].some((c) => c.startsWith('refreshToken='))).toBe(true);
    });

    it('rejects duplicate email registration', async () => {
      await request(app).post(`${base}/auth/register`).send(testUser);
      const res = await request(app).post(`${base}/auth/register`).send(testUser);

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('rejects a weak password', async () => {
      const res = await request(app)
        .post(`${base}/auth/register`)
        .send({ ...testUser, password: 'weak' });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /auth/login', () => {
    beforeEach(async () => {
      await request(app).post(`${base}/auth/register`).send(testUser);
    });

    it('logs in with correct credentials', async () => {
      const res = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: testUser.email, password: testUser.password });

      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toEqual(expect.any(String));
    });

    it('rejects incorrect password', async () => {
      const res = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: testUser.email, password: 'WrongPass1' });

      expect(res.status).toBe(401);
    });
  });

  describe('Session lifecycle', () => {
    let accessToken;
    let cookie;

    beforeEach(async () => {
      const res = await request(app).post(`${base}/auth/register`).send(testUser);
      accessToken = res.body.data.accessToken;
      [cookie] = res.headers['set-cookie'];
    });

    it('GET /auth/me returns the current user when authenticated', async () => {
      const res = await request(app)
        .get(`${base}/auth/me`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe(testUser.email);
    });

    it('GET /auth/me rejects requests without a token', async () => {
      const res = await request(app).get(`${base}/auth/me`);
      expect(res.status).toBe(401);
    });

    it('POST /auth/refresh-token rotates the refresh token and returns a new access token', async () => {
      const res = await request(app).post(`${base}/auth/refresh-token`).set('Cookie', cookie);

      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toEqual(expect.any(String));

      const reuseRes = await request(app).post(`${base}/auth/refresh-token`).set('Cookie', cookie);
      expect(reuseRes.status).toBe(401);
    });

    it('POST /auth/logout revokes the session so refresh fails afterward', async () => {
      await request(app).post(`${base}/auth/logout`).set('Cookie', cookie);
      const res = await request(app).post(`${base}/auth/refresh-token`).set('Cookie', cookie);

      expect(res.status).toBe(401);
    });
  });

  describe('POST /auth/change-password', () => {
    it('changes the password and invalidates the old one', async () => {
      const registerRes = await request(app).post(`${base}/auth/register`).send(testUser);
      const { accessToken } = registerRes.body.data;

      const changeRes = await request(app)
        .patch(`${base}/auth/change-password`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ currentPassword: testUser.password, newPassword: 'NewPassw0rd1' });

      expect(changeRes.status).toBe(200);

      const loginOld = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: testUser.email, password: testUser.password });
      expect(loginOld.status).toBe(401);

      const loginNew = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: testUser.email, password: 'NewPassw0rd1' });
      expect(loginNew.status).toBe(200);
    });
  });

  describe('POST /auth/forgot-password', () => {
    it('always responds with a generic success message', async () => {
      const res = await request(app)
        .post(`${base}/auth/forgot-password`)
        .send({ email: 'unknown@example.com' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
