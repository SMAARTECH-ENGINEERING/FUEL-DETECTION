const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/user.model');
const Company = require('../src/models/company.model');
const Vehicle = require('../src/models/vehicle.model');
const Device = require('../src/models/device.model');
const Telemetry = require('../src/models/telemetry.model');
const Geofence = require('../src/models/geofence.model');
const GeofenceEvent = require('../src/models/geofenceEvent.model');
const Alert = require('../src/models/alert.model');
const { ROLES } = require('../src/constants/roles');

const base = env.apiPrefix;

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

  return { accessToken, companyId, vehicleId, apiKey: apiKeyRes.body.data.apiKey };
};

const sendReading = (apiKey, overrides = {}) =>
  request(app)
    .post(`${base}/telemetry`)
    .set('X-Device-Api-Key', apiKey)
    .send({ timestamp: new Date().toISOString(), ...overrides });

const CIRCLE_CENTER = { lat: 10, lng: 20 };
const INSIDE_CIRCLE = { lat: 10.01, lng: 20 }; // ~1.1km from center
const OUTSIDE_CIRCLE = { lat: 10.5, lng: 20 }; // ~55km from center

const SQUARE_POLYGON = [
  { lat: 10, lng: 20 },
  { lat: 10, lng: 20.1 },
  { lat: 10.1, lng: 20.1 },
  { lat: 10.1, lng: 20 },
];
const INSIDE_POLYGON = { lat: 10.05, lng: 20.05 };
const OUTSIDE_POLYGON = { lat: 11, lng: 21 };

describe('Geofence', () => {
  beforeAll(async () => {
    await mongoose.connect(env.mongoUri);
  });

  afterEach(async () => {
    await User.deleteMany({});
    await Company.deleteMany({});
    await Vehicle.deleteMany({});
    await Device.deleteMany({});
    await Telemetry.deleteMany({});
    await Geofence.deleteMany({});
    await GeofenceEvent.deleteMany({});
    await Alert.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe('POST /geofences (creation + validation)', () => {
    it('creates a circle geofence', async () => {
      const setup = await setupInstalledDevice('admin1@example.com', 'Fleet One', 'ONE-001', 'SN-GF-001');
      const res = await request(app)
        .post(`${base}/geofences`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ name: 'Depot', type: 'circle', center: CIRCLE_CENTER, radiusKm: 5 });

      expect(res.status).toBe(201);
      expect(res.body.data.geofence.type).toBe('circle');
      expect(res.body.data.geofence.status).toBe('active');
    });

    it('rejects a circle missing radiusKm and a polygon missing points', async () => {
      const setup = await setupInstalledDevice('admin2@example.com', 'Fleet Two', 'TWO-001', 'SN-GF-002');

      const badCircle = await request(app)
        .post(`${base}/geofences`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ name: 'Bad Circle', type: 'circle', center: CIRCLE_CENTER });
      expect(badCircle.status).toBe(400);

      const badPolygon = await request(app)
        .post(`${base}/geofences`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ name: 'Bad Polygon', type: 'polygon', polygon: [{ lat: 1, lng: 1 }] });
      expect(badPolygon.status).toBe(400);
    });

    it('rejects specific_vehicles without a vehicles array', async () => {
      const setup = await setupInstalledDevice('admin3@example.com', 'Fleet Three', 'THREE-001', 'SN-GF-003');
      const res = await request(app)
        .post(`${base}/geofences`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          name: 'Restricted',
          type: 'circle',
          center: CIRCLE_CENTER,
          radiusKm: 5,
          appliesTo: 'specific_vehicles',
        });
      expect(res.status).toBe(400);
    });

    it('rejects viewer from creating a geofence but allows listing', async () => {
      const setup = await setupInstalledDevice('admin4@example.com', 'Fleet Four', 'FOUR-001', 'SN-GF-004');
      await User.create({
        name: 'V',
        email: 'viewer4@example.com',
        password: 'Passw0rd123',
        role: ROLES.VIEWER,
        company: setup.companyId,
      });
      const loginRes = await request(app)
        .post(`${base}/auth/login`)
        .send({ email: 'viewer4@example.com', password: 'Passw0rd123' });

      const createRes = await request(app)
        .post(`${base}/geofences`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`)
        .send({ name: 'Depot', type: 'circle', center: CIRCLE_CENTER, radiusKm: 5 });
      expect(createRes.status).toBe(403);

      const listRes = await request(app)
        .get(`${base}/geofences`)
        .set('Authorization', `Bearer ${loginRes.body.data.accessToken}`);
      expect(listRes.status).toBe(200);
    });
  });

  describe('Crossing detection (circle, via telemetry ingest)', () => {
    it('detects enter then exit, and re-detects enter on re-entry', async () => {
      const setup = await setupInstalledDevice('admin5@example.com', 'Fleet Five', 'FIVE-001', 'SN-GF-005');
      const geofenceRes = await request(app)
        .post(`${base}/geofences`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ name: 'Depot', type: 'circle', center: CIRCLE_CENTER, radiusKm: 5 });
      const geofenceId = geofenceRes.body.data.geofence._id;

      await sendReading(setup.apiKey, { location: INSIDE_CIRCLE, speed: 10 });
      let events = await GeofenceEvent.find({ geofence: geofenceId }).sort('timestamp');
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('enter');

      let alerts = await Alert.find({ vehicle: setup.vehicleId });
      expect(alerts).toHaveLength(1);
      expect(alerts[0].type).toBe('geofence');
      expect(alerts[0].sourceModel).toBe('GeofenceEvent');

      // still inside — no new event
      await sendReading(setup.apiKey, { location: INSIDE_CIRCLE, speed: 10 });
      events = await GeofenceEvent.find({ geofence: geofenceId });
      expect(events).toHaveLength(1);

      // now leaves
      await sendReading(setup.apiKey, { location: OUTSIDE_CIRCLE, speed: 10 });
      events = await GeofenceEvent.find({ geofence: geofenceId }).sort('timestamp');
      expect(events).toHaveLength(2);
      expect(events[1].eventType).toBe('exit');

      alerts = await Alert.find({ vehicle: setup.vehicleId });
      expect(alerts).toHaveLength(2);

      // re-enters
      await sendReading(setup.apiKey, { location: INSIDE_CIRCLE, speed: 10 });
      events = await GeofenceEvent.find({ geofence: geofenceId }).sort('timestamp');
      expect(events).toHaveLength(3);
      expect(events[2].eventType).toBe('enter');
    });

    it('records an exit for state-tracking even when alertOn is enter-only, without creating a second alert', async () => {
      const setup = await setupInstalledDevice('admin6@example.com', 'Fleet Six', 'SIX-001', 'SN-GF-006');
      const geofenceRes = await request(app)
        .post(`${base}/geofences`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ name: 'Depot', type: 'circle', center: CIRCLE_CENTER, radiusKm: 5, alertOn: 'enter' });
      const geofenceId = geofenceRes.body.data.geofence._id;

      await sendReading(setup.apiKey, { location: INSIDE_CIRCLE, speed: 10 });
      await sendReading(setup.apiKey, { location: OUTSIDE_CIRCLE, speed: 10 });

      const events = await GeofenceEvent.find({ geofence: geofenceId }).sort('timestamp');
      expect(events).toHaveLength(2);
      expect(events.map((e) => e.eventType)).toEqual(['enter', 'exit']);

      // only the 'enter' should have produced an Alert (alertOn: 'enter')
      const alerts = await Alert.find({ vehicle: setup.vehicleId });
      expect(alerts).toHaveLength(1);

      // re-entering should be detected as a fresh enter (state correctly
      // reset by the recorded exit, even though exit didn't alert)
      await sendReading(setup.apiKey, { location: INSIDE_CIRCLE, speed: 10 });
      const eventsAfterReentry = await GeofenceEvent.find({ geofence: geofenceId }).sort('timestamp');
      expect(eventsAfterReentry).toHaveLength(3);
      expect(eventsAfterReentry[2].eventType).toBe('enter');
    });
  });

  describe('Crossing detection (polygon)', () => {
    it('detects entry into a polygon zone', async () => {
      const setup = await setupInstalledDevice('admin7@example.com', 'Fleet Seven', 'SEVEN-001', 'SN-GF-007');
      const geofenceRes = await request(app)
        .post(`${base}/geofences`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ name: 'Zone', type: 'polygon', polygon: SQUARE_POLYGON });
      const geofenceId = geofenceRes.body.data.geofence._id;

      await sendReading(setup.apiKey, { location: OUTSIDE_POLYGON, speed: 10 });
      let events = await GeofenceEvent.find({ geofence: geofenceId });
      expect(events).toHaveLength(0);

      await sendReading(setup.apiKey, { location: INSIDE_POLYGON, speed: 10 });
      events = await GeofenceEvent.find({ geofence: geofenceId });
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('enter');
    });
  });

  describe('appliesTo: specific_vehicles', () => {
    it('only evaluates the vehicles it is scoped to', async () => {
      const setup = await setupInstalledDevice('admin8@example.com', 'Fleet Eight', 'EIGHT-001', 'SN-GF-008a');

      const otherVehicleRes = await request(app)
        .post(`${base}/vehicles`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          registrationNumber: 'EIGHT-002',
          make: 'Ford',
          model: 'Transit',
          year: 2022,
          fuelType: 'diesel',
          fuelTankCapacity: 100,
        });
      const otherDeviceRes = await request(app)
        .post(`${base}/devices`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ deviceType: 'combined', serialNumber: 'SN-GF-008b' });
      await request(app)
        .post(`${base}/devices/${otherDeviceRes.body.data.device._id}/install`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ vehicleId: otherVehicleRes.body.data.vehicle._id });
      const otherApiKeyRes = await request(app)
        .post(`${base}/devices/${otherDeviceRes.body.data.device._id}/api-key`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      const geofenceRes = await request(app)
        .post(`${base}/geofences`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({
          name: 'VIP Only',
          type: 'circle',
          center: CIRCLE_CENTER,
          radiusKm: 5,
          appliesTo: 'specific_vehicles',
          vehicles: [setup.vehicleId],
        });
      const geofenceId = geofenceRes.body.data.geofence._id;

      // the scoped vehicle triggers it
      await sendReading(setup.apiKey, { location: INSIDE_CIRCLE, speed: 10 });
      let events = await GeofenceEvent.find({ geofence: geofenceId });
      expect(events).toHaveLength(1);

      // the other vehicle, same company, same location, does not
      await sendReading(otherApiKeyRes.body.data.apiKey, { location: INSIDE_CIRCLE, speed: 10 });
      events = await GeofenceEvent.find({ geofence: geofenceId });
      expect(events).toHaveLength(1);
    });
  });

  describe('Ownership and lifecycle', () => {
    it("rejects a company_admin viewing another company's geofence", async () => {
      const setup1 = await setupInstalledDevice('admin9@example.com', 'Fleet Nine', 'NINE-001', 'SN-GF-009');
      const setup2 = await setupInstalledDevice('admin10@example.com', 'Fleet Ten', 'TEN-001', 'SN-GF-010');
      const geofenceRes = await request(app)
        .post(`${base}/geofences`)
        .set('Authorization', `Bearer ${setup2.accessToken}`)
        .send({ name: 'Depot', type: 'circle', center: CIRCLE_CENTER, radiusKm: 5 });

      const res = await request(app)
        .get(`${base}/geofences/${geofenceRes.body.data.geofence._id}`)
        .set('Authorization', `Bearer ${setup1.accessToken}`);
      expect(res.status).toBe(403);
    });

    it('deactivates then reactivates a geofence', async () => {
      const setup = await setupInstalledDevice('admin11@example.com', 'Fleet Eleven', 'ELEVEN-001', 'SN-GF-011');
      const geofenceRes = await request(app)
        .post(`${base}/geofences`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ name: 'Depot', type: 'circle', center: CIRCLE_CENTER, radiusKm: 5 });
      const geofenceId = geofenceRes.body.data.geofence._id;

      const deactivateRes = await request(app)
        .delete(`${base}/geofences/${geofenceId}`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(deactivateRes.status).toBe(200);
      expect(deactivateRes.body.data.geofence.status).toBe('inactive');

      // an inactive geofence should not trigger detection
      await sendReading(setup.apiKey, { location: INSIDE_CIRCLE, speed: 10 });
      const events = await GeofenceEvent.find({ geofence: geofenceId });
      expect(events).toHaveLength(0);

      const reactivateRes = await request(app)
        .patch(`${base}/geofences/${geofenceId}/reactivate`)
        .set('Authorization', `Bearer ${setup.accessToken}`);
      expect(reactivateRes.status).toBe(200);
      expect(reactivateRes.body.data.geofence.status).toBe('active');
    });
  });

  describe('GET /geofences/:id/events', () => {
    it('lists the crossing history for a geofence', async () => {
      const setup = await setupInstalledDevice('admin12@example.com', 'Fleet Twelve', 'TWELVE-001', 'SN-GF-012');
      const geofenceRes = await request(app)
        .post(`${base}/geofences`)
        .set('Authorization', `Bearer ${setup.accessToken}`)
        .send({ name: 'Depot', type: 'circle', center: CIRCLE_CENTER, radiusKm: 5 });
      const geofenceId = geofenceRes.body.data.geofence._id;

      await sendReading(setup.apiKey, { location: INSIDE_CIRCLE, speed: 10 });
      await sendReading(setup.apiKey, { location: OUTSIDE_CIRCLE, speed: 10 });

      const res = await request(app)
        .get(`${base}/geofences/${geofenceId}/events`)
        .set('Authorization', `Bearer ${setup.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
    });
  });
});
