const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');

describe('GET /api/v1/health', () => {
  afterAll(async () => {
    await mongoose.disconnect();
  });

  it('returns a healthy response envelope', async () => {
    const res = await request(app).get(`${env.apiPrefix}/health`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('uptimeSeconds');
    expect(res.body.data).toHaveProperty('environment');
  });

  it('returns 404 for unknown routes', async () => {
    const res = await request(app).get(`${env.apiPrefix}/does-not-exist`);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
