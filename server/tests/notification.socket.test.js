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
const FuelEvent = require('../src/models/fuelEvent.model');
const TheftAlert = require('../src/models/theftAlert.model');
const Alert = require('../src/models/alert.model');
const Notification = require('../src/models/notification.model');
const initSockets = require('../src/sockets');
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;

let httpServer;
let port;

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

  return { accessToken, companyId, vehicleId, adminUserId: user._id, apiKey: apiKeyRes.body.data.apiKey };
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

const connectClient = (token) =>
  ioClient(`http://localhost:${port}/notifications`, {
    auth: { token },
    transports: ['websocket'],
    reconnection: false,
    forceNew: true,
  });

describe('Notifications Socket.IO namespace', () => {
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
    await FuelEvent.deleteMany({});
    await TheftAlert.deleteMany({});
    await Alert.deleteMany({});
    await Notification.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await new Promise((resolve) => httpServer.close(resolve));
  });

  it('delivers a live notification:new event to the recipient', async () => {
    const setup = await setupInstalledDevice('admin1@example.com', 'Fleet One', 'ONE-001', 'SN-NS-001');

    await new Promise((resolve, reject) => {
      const client = connectClient(setup.accessToken);
      const timeout = setTimeout(() => reject(new Error('Timed out waiting for notification:new')), 5000);

      client.on('connect', () => {
        triggerTheftAlert(setup.apiKey).catch(reject);
      });

      client.on('notification:new', (payload) => {
        clearTimeout(timeout);
        expect(payload.alert.vehicle).toBe(setup.vehicleId);
        expect(payload.alert.severity).toBe('high');
        expect(payload.notification.channel).toBe('in_app');
        client.close();
        resolve();
      });

      client.on('connect_error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  });

  it('does not deliver a notification to a user who is not a recipient', async () => {
    const setup = await setupInstalledDevice('admin2@example.com', 'Fleet Two', 'TWO-001', 'SN-NS-002');
    const viewer = await User.create({
      name: 'V',
      email: 'viewer2@example.com',
      password: 'Passw0rd123',
      role: ROLES.VIEWER,
      company: setup.companyId,
    });
    const viewerLogin = await request(app)
      .post(`${base}/auth/login`)
      .send({ email: 'viewer2@example.com', password: 'Passw0rd123' });

    await new Promise((resolve, reject) => {
      const client = connectClient(viewerLogin.body.data.accessToken);
      let received = false;

      client.on('notification:new', () => {
        received = true;
      });

      client.on('connect', () => {
        triggerTheftAlert(setup.apiKey)
          .then(() => {
            setTimeout(() => {
              expect(received).toBe(false);
              client.close();
              resolve();
            }, 800);
          })
          .catch(reject);
      });

      client.on('connect_error', reject);
    });
    expect(viewer).toBeDefined();
  });
});
