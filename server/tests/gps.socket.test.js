const http = require('http');
const { Server } = require('socket.io');
const { io: ioClient } = require('socket.io-client');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Vehicle = require('../src/models/vehicle.model');
const Device = require('../src/models/device.model');
const Telemetry = require('../src/models/telemetry.model');
const initSockets = require('../src/sockets');
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;

let httpServer;
let port;

const setupInstalledDevice = async (adminEmail, companyName, registrationNumber, serialNumber) => {
  const reg = await request(app)
    .post(`${base}/auth/register`)
    .send({ name: 'Admin', email: adminEmail, password: 'Passw0rd123' });
  const { accessToken } = reg.body.data;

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
      fuelTankCapacity: 80,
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

  return { accessToken, companyId, vehicleId, deviceId, apiKey: apiKeyRes.body.data.apiKey };
};

const connectClient = (token, extraQuery = {}) =>
  ioClient(`http://localhost:${port}/gps`, {
    auth: { token },
    query: extraQuery,
    transports: ['websocket'],
    reconnection: false,
    forceNew: true,
  });

describe('GPS Socket.IO namespace', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
    httpServer = http.createServer(app);
    const io = new Server(httpServer, { cors: { origin: '*' } });
    initSockets(io);
    await new Promise((resolve) => {
      httpServer.listen(0, () => {
        port = httpServer.address().port;
        resolve();
      });
    });
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Vehicle.deleteMany({});
    await Device.deleteMany({});
    await Telemetry.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await new Promise((resolve) => httpServer.close(resolve));
  });

  it('rejects a connection with no token', (done) => {
    const client = connectClient(undefined);
    client.on('connect_error', (err) => {
      expect(err.message).toMatch(/token is required/i);
      client.close();
      done();
    });
  });

  it('rejects a connection for a role without gps:read (driver)', async () => {
    const setup = await setupInstalledDevice('admin1@example.com', 'Fleet One', 'ONE-001', 'SN-S-001');
    await User.create({
      name: 'D',
      email: 'driver1@example.com',
      password: 'Passw0rd123',
      role: ROLES.DRIVER,
      company: setup.companyId,
    });
    const loginRes = await request(app)
      .post(`${base}/auth/login`)
      .send({ email: 'driver1@example.com', password: 'Passw0rd123' });

    await new Promise((resolve) => {
      const client = connectClient(loginRes.body.data.accessToken);
      client.on('connect_error', (err) => {
        expect(err.message).toMatch(/permission/i);
        client.close();
        resolve();
      });
    });
  });

  it('delivers a live vehicle:location event to a client in the same company room', async () => {
    const setup = await setupInstalledDevice('admin2@example.com', 'Fleet Two', 'TWO-001', 'SN-S-002');

    await new Promise((resolve, reject) => {
      const client = connectClient(setup.accessToken);
      const timeout = setTimeout(() => reject(new Error('Timed out waiting for vehicle:location')), 4000);

      client.on('connect', () => {
        request(app)
          .post(`${base}/telemetry`)
          .set('X-Device-Api-Key', setup.apiKey)
          .send({ timestamp: new Date().toISOString(), location: { lat: 9.99, lng: 8.88 }, speed: 42 })
          .catch(reject);
      });

      client.on('vehicle:location', (payload) => {
        clearTimeout(timeout);
        expect(payload.vehicle).toBe(setup.vehicleId);
        expect(payload.location).toEqual({ lat: 9.99, lng: 8.88 });
        expect(payload.speed).toBe(42);
        client.close();
        resolve();
      });

      client.on('connect_error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  });

  it('does not deliver another company\'s vehicle:location event', async () => {
    const setup1 = await setupInstalledDevice('admin3@example.com', 'Fleet Three', 'THREE-001', 'SN-S-003');
    const setup2 = await setupInstalledDevice('admin4@example.com', 'Fleet Four', 'FOUR-001', 'SN-S-004');

    await new Promise((resolve, reject) => {
      const client = connectClient(setup1.accessToken);
      let received = false;

      client.on('vehicle:location', () => {
        received = true;
      });

      client.on('connect', () => {
        request(app)
          .post(`${base}/telemetry`)
          .set('X-Device-Api-Key', setup2.apiKey)
          .send({ timestamp: new Date().toISOString(), location: { lat: 1, lng: 1 } })
          .then(() => {
            setTimeout(() => {
              expect(received).toBe(false);
              client.close();
              resolve();
            }, 500);
          })
          .catch(reject);
      });

      client.on('connect_error', reject);
    });
  });
});
