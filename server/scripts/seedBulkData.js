/**
 * One-off bulk data seed for local exploration/demo purposes.
 *
 * Writes directly to the Mongoose models (bypassing the HTTP/service layer,
 * per explicit user choice) into whatever database MONGO_URI in .env points
 * at — the same live/dev database the running server uses. Because this
 * bypasses the real ingest/detection pipeline, FuelEvent/TheftAlert/Trip/
 * Alert/Notification records are constructed directly here to look
 * consistent with the seeded Telemetry, rather than actually being detected.
 *
 * Run with: node scripts/seedBulkData.js
 * Safe to re-run: uses distinct emails per run (timestamp-suffixed) so it
 * only ever adds new companies, never touches/deletes existing data.
 */
const mongoose = require('mongoose');
const env = require('../src/config/env');

const Company = require('../src/models/company.model');
const User = require('../src/models/user.model');
const Driver = require('../src/models/driver.model');
const Vehicle = require('../src/models/vehicle.model');
const Device = require('../src/models/device.model');
const Telemetry = require('../src/models/telemetry.model');
const Trip = require('../src/models/trip.model');
const FuelEvent = require('../src/models/fuelEvent.model');
const TheftAlert = require('../src/models/theftAlert.model');
const MaintenanceSchedule = require('../src/models/maintenanceSchedule.model');
const MaintenanceRecord = require('../src/models/maintenanceRecord.model');
const Geofence = require('../src/models/geofence.model');
const GeofenceEvent = require('../src/models/geofenceEvent.model');
const Alert = require('../src/models/alert.model');
const Notification = require('../src/models/notification.model');
const Subscription = require('../src/models/subscription.model');

const { ROLES } = require('../src/constants/roles');
const { SUBSCRIPTION_PLANS, SUBSCRIPTION_STATUSES } = require('../src/constants/subscription');

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const RUN_TAG = Date.now().toString(36); // keeps every run's emails unique so re-running only adds data

const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const pick = (arr) => arr[randInt(0, arr.length - 1)];
const daysAgo = (n) => new Date(Date.now() - n * DAY_MS);

const COMPANY_DEFS = [
  { name: `Summit Logistics ${RUN_TAG}`, city: 'Denver', origin: { lat: 39.7392, lng: -104.9903 } },
  { name: `Coastal Freight ${RUN_TAG}`, city: 'San Diego', origin: { lat: 32.7157, lng: -117.1611 } },
  { name: `Highland Haulers ${RUN_TAG}`, city: 'Edinburgh', origin: { lat: 55.9533, lng: -3.1883 } },
];

const VEHICLE_MAKES = [
  { make: 'Ford', model: 'Transit', fuelType: 'diesel', tank: 100 },
  { make: 'Mercedes-Benz', model: 'Sprinter', fuelType: 'diesel', tank: 90 },
  { make: 'Isuzu', model: 'NPR', fuelType: 'diesel', tank: 120 },
  { make: 'Toyota', model: 'Hiace', fuelType: 'petrol', tank: 70 },
];

const summary = {
  companies: 0,
  users: 0,
  drivers: 0,
  vehicles: 0,
  devices: 0,
  telemetry: 0,
  trips: 0,
  fuelEvents: 0,
  theftAlerts: 0,
  maintenanceSchedules: 0,
  maintenanceRecords: 0,
  geofences: 0,
  geofenceEvents: 0,
  alerts: 0,
  notifications: 0,
  subscriptions: 0,
};

const credentials = [];

/** Small random walk away from and back toward `origin`, in degrees. */
const jitterPosition = (origin, spreadKm, progress) => {
  // progress in [0,1]: 0 = at origin, 0.5 = furthest out, 1 = back at origin
  const outAndBack = 1 - Math.abs(progress * 2 - 1);
  const km = spreadKm * outAndBack;
  const kmPerDegreeLat = 111;
  const kmPerDegreeLng = 111 * Math.cos((origin.lat * Math.PI) / 180);
  return {
    lat: origin.lat + (km / kmPerDegreeLat) * Math.sin(progress * Math.PI * 2),
    lng: origin.lng + (km / kmPerDegreeLng) * Math.cos(progress * Math.PI * 2),
  };
};

const seedCompany = async (def, index) => {
  const adminEmail = `admin${index}.${RUN_TAG}@example.com`;
  const fleetManagerEmail = `fleetmanager${index}.${RUN_TAG}@example.com`;
  const viewerEmail = `viewer${index}.${RUN_TAG}@example.com`;
  const password = 'Passw0rd123';

  const admin = await User.create({
    name: `${def.name} Admin`,
    email: adminEmail,
    password,
    role: ROLES.COMPANY_ADMIN,
    isActive: true,
  });

  const company = await Company.create({
    name: def.name,
    email: `contact@${def.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}.example.com`,
    phone: `+1-555-${randInt(1000000, 9999999)}`,
    industry: 'Logistics',
    createdBy: admin._id,
  });
  admin.company = company._id;
  await admin.save({ validateBeforeSave: false });

  const subscription = await Subscription.create({
    company: company._id,
    plan: SUBSCRIPTION_PLANS.FREE,
    status: SUBSCRIPTION_STATUSES.TRIALING,
    trialEndsAt: new Date(Date.now() + 14 * DAY_MS),
  });
  summary.subscriptions += 1;

  const fleetManager = await User.create({
    name: `${def.name} Fleet Manager`,
    email: fleetManagerEmail,
    password,
    role: ROLES.FLEET_MANAGER,
    company: company._id,
    isActive: true,
  });
  const viewer = await User.create({
    name: `${def.name} Viewer`,
    email: viewerEmail,
    password,
    role: ROLES.VIEWER,
    company: company._id,
    isActive: true,
  });
  summary.users += 3;
  credentials.push({ company: company.name, role: 'company_admin', email: adminEmail, password });
  credentials.push({ company: company.name, role: 'fleet_manager', email: fleetManagerEmail, password });
  credentials.push({ company: company.name, role: 'viewer', email: viewerEmail, password });

  // Two drivers with real Driver profiles, each assigned to a vehicle below.
  const driverUsers = [];
  for (let d = 0; d < 2; d += 1) {
    const driverEmail = `driver${index}_${d}.${RUN_TAG}@example.com`;
    const driverUser = await User.create({
      name: `${def.name} Driver ${d + 1}`,
      email: driverEmail,
      password,
      role: ROLES.DRIVER,
      company: company._id,
      isActive: true,
    });
    const driver = await Driver.create({
      user: driverUser._id,
      company: company._id,
      licenseNumber: `LIC-${index}-${d}-${RUN_TAG}`,
      licenseExpiry: new Date(Date.now() + 365 * DAY_MS),
      status: 'active',
    });
    driverUsers.push(driverUser);
    credentials.push({ company: company.name, role: 'driver', email: driverEmail, password });
    summary.users += 1;
    summary.drivers += 1;
  }

  // --- Vehicles + devices ---
  const vehicles = [];
  for (let v = 0; v < 4; v += 1) {
    const spec = VEHICLE_MAKES[v % VEHICLE_MAKES.length];
    const vehicle = await Vehicle.create({
      company: company._id,
      registrationNumber: `${def.city.slice(0, 3).toUpperCase()}-${index}${v}${RUN_TAG.slice(-3).toUpperCase()}`,
      make: spec.make,
      model: spec.model,
      year: randInt(2018, 2024),
      fuelType: spec.fuelType,
      fuelTankCapacity: spec.tank,
      odometerReading: randInt(20000, 60000),
      status: 'active',
      assignedDriver: v < driverUsers.length ? (await Driver.findOne({ user: driverUsers[v]._id }))._id : null,
    });
    vehicles.push(vehicle);
    summary.vehicles += 1;

    const device = await Device.create({
      company: company._id,
      vehicle: vehicle._id,
      deviceType: 'combined',
      serialNumber: `SN-${index}${v}-${RUN_TAG}`,
      status: 'active',
      installedAt: daysAgo(20),
    });
    summary.devices += 1;

    await seedVehicleHistory({ company, vehicle, device, origin: def.origin, vehicleIndex: v });
  }

  // --- Geofence around the depot, with a couple of crossing events on vehicle 0 ---
  const geofence = await Geofence.create({
    company: company._id,
    name: `${def.city} Depot`,
    type: 'circle',
    center: def.origin,
    radiusKm: 5,
    appliesTo: 'all_vehicles',
    alertOn: 'both',
    status: 'active',
    createdBy: admin._id,
  });
  summary.geofences += 1;

  const exitEvent = await GeofenceEvent.create({
    geofence: geofence._id,
    vehicle: vehicles[0]._id,
    company: company._id,
    eventType: 'exit',
    location: jitterPosition(def.origin, 20, 0.3),
    timestamp: daysAgo(3),
  });
  const enterEvent = await GeofenceEvent.create({
    geofence: geofence._id,
    vehicle: vehicles[0]._id,
    company: company._id,
    eventType: 'enter',
    location: def.origin,
    timestamp: daysAgo(2),
  });
  summary.geofenceEvents += 2;

  const geofenceAlert = await Alert.create({
    company: company._id,
    vehicle: vehicles[0]._id,
    type: 'geofence',
    sourceModel: 'GeofenceEvent',
    sourceId: enterEvent._id,
    severity: 'medium',
    title: `Vehicle entered geofence "${geofence.name}"`,
    message: `The vehicle entered the "${geofence.name}" zone.`,
    status: 'unread',
    createdAt: daysAgo(2),
  });
  summary.alerts += 1;
  await notifyAdmins([admin, fleetManager], company, geofenceAlert);

  return { company, admin, fleetManager, viewer, vehicles };
};

const seedVehicleHistory = async ({ company, vehicle, device, origin, vehicleIndex }) => {
  // --- Telemetry: 14 days, every 3 hours (~8/day) ---
  const readings = [];
  const totalHours = 14 * 24;
  let fuelLevel = randInt(70, 95);
  let odometer = vehicle.odometerReading;
  let refueledAt = null;

  for (let h = totalHours; h >= 0; h -= 3) {
    const timestamp = new Date(Date.now() - h * HOUR_MS);
    const dayProgress = (h % 24) / 24; // simple out-and-back pattern within each day
    const isDriving = dayProgress > 0.25 && dayProgress < 0.75;
    const location = isDriving ? jitterPosition(origin, 15 + vehicleIndex * 5, dayProgress) : origin;
    const speed = isDriving ? randInt(20, 90) : 0;

    if (isDriving) odometer += randInt(2, 8);

    // Gradual consumption while driving; one scheduled refuel near the midpoint.
    if (isDriving) fuelLevel = Math.max(fuelLevel - rand(0.5, 2), 5);
    if (h === Math.round(totalHours / 2) && fuelLevel < 50) {
      fuelLevel = randInt(85, 98);
      refueledAt = timestamp;
    }

    readings.push({
      device: device._id,
      vehicle: vehicle._id,
      company: company._id,
      timestamp,
      receivedAt: timestamp,
      location,
      speed,
      heading: randInt(0, 359),
      fuelLevel: Math.round(fuelLevel * 10) / 10,
      odometer: Math.round(odometer),
      engineStatus: isDriving ? 'on' : 'off',
      batteryLevel: randInt(70, 100),
    });
  }

  await Telemetry.insertMany(readings);
  summary.telemetry += readings.length;
  vehicle.odometerReading = odometer;
  await vehicle.save({ validateBeforeSave: false });

  // --- A handful of completed trips spread across the window ---
  const tripCount = randInt(3, 5);
  for (let t = 0; t < tripCount; t += 1) {
    const startTime = daysAgo(randInt(1, 13));
    const durationMin = randInt(20, 90);
    const distanceKm = Math.round(rand(5, 60) * 10) / 10;
    await Trip.create({
      company: company._id,
      vehicle: vehicle._id,
      status: 'completed',
      startTime,
      endTime: new Date(startTime.getTime() + durationMin * 60 * 1000),
      startLocation: origin,
      endLocation: jitterPosition(origin, 10, 0.5),
      startOdometer: odometer - distanceKm,
      endOdometer: odometer,
      lastMovementAt: new Date(startTime.getTime() + durationMin * 60 * 1000),
      lastMovementLocation: origin,
      lastMovementOdometer: odometer,
      distanceKm,
      maxSpeed: randInt(60, 100),
      avgSpeed: randInt(25, 55),
      durationSeconds: durationMin * 60,
    });
    summary.trips += 1;
  }

  // --- A refuel FuelEvent (if one occurred) + one drop event ---
  if (refueledAt) {
    await FuelEvent.create({
      vehicle: vehicle._id,
      company: company._id,
      type: 'refuel',
      previousLevel: 40,
      currentLevel: 92,
      changePercent: 52,
      changeLiters: Math.round((52 / 100) * vehicle.fuelTankCapacity),
      previousTimestamp: new Date(refueledAt.getTime() - HOUR_MS),
      currentTimestamp: refueledAt,
      detectedAt: refueledAt,
    });
    summary.fuelEvents += 1;
  }

  // One vehicle per company (index 0) gets a real theft-relevant drop + alert.
  if (vehicleIndex === 0) {
    const dropAt = daysAgo(4);
    const dropEvent = await FuelEvent.create({
      vehicle: vehicle._id,
      company: company._id,
      type: 'drop',
      previousLevel: 88,
      currentLevel: 55,
      changePercent: -33,
      changeLiters: -Math.round((33 / 100) * vehicle.fuelTankCapacity),
      previousTimestamp: new Date(dropAt.getTime() - 2 * HOUR_MS),
      currentTimestamp: dropAt,
      detectedAt: dropAt,
    });
    summary.fuelEvents += 1;

    const theftAlert = await TheftAlert.create({
      vehicle: vehicle._id,
      company: company._id,
      fuelEvent: dropEvent._id,
      severity: 'high',
      status: 'open',
      dropPercent: 33,
      dropLiters: Math.round((33 / 100) * vehicle.fuelTankCapacity),
      distanceKm: 0,
      wasStationary: true,
      windowStart: dropEvent.previousTimestamp,
      windowEnd: dropEvent.currentTimestamp,
      detectedAt: dropAt,
    });
    summary.theftAlerts += 1;

    const alert = await Alert.create({
      company: company._id,
      vehicle: vehicle._id,
      type: 'theft',
      sourceModel: 'TheftAlert',
      sourceId: theftAlert._id,
      severity: 'high',
      title: 'Possible fuel theft detected (high severity)',
      message: `A 33% fuel drop (${theftAlert.dropLiters}L) was detected while the vehicle was stationary.`,
      status: 'unread',
      createdAt: dropAt,
    });
    summary.alerts += 1;

    const admins = await User.find({ company: company._id, role: { $in: [ROLES.COMPANY_ADMIN, ROLES.FLEET_MANAGER] } });
    await notifyAdmins(admins, company, alert);
  }

  // --- Maintenance: one km-based schedule (some already due), one completed record ---
  const createdBy = (await User.findOne({ company: company._id, role: ROLES.COMPANY_ADMIN }))._id;
  const dueAlready = vehicleIndex % 2 === 0;
  const schedule = await MaintenanceSchedule.create({
    company: company._id,
    vehicle: vehicle._id,
    type: 'oil_change',
    intervalKm: 10000,
    lastServiceOdometer: odometer - (dueAlready ? 10500 : 4000),
    lastServiceDate: daysAgo(60),
    nextDueOdometer: odometer - (dueAlready ? 10500 : 4000) + 10000,
    dueAlertedAt: dueAlready ? daysAgo(1) : null,
    createdBy,
  });
  summary.maintenanceSchedules += 1;

  if (dueAlready) {
    const maintAlert = await Alert.create({
      company: company._id,
      vehicle: vehicle._id,
      type: 'maintenance',
      sourceModel: 'MaintenanceSchedule',
      sourceId: schedule._id,
      severity: 'medium',
      title: 'Maintenance due: oil change',
      message: `Scheduled oil change is now due at ${schedule.nextDueOdometer} km.`,
      status: 'unread',
      createdAt: daysAgo(1),
    });
    summary.alerts += 1;
  }

  await MaintenanceRecord.create({
    company: company._id,
    vehicle: vehicle._id,
    type: 'tire_rotation',
    serviceDate: daysAgo(30),
    odometerAtService: odometer - 3000,
    cost: Math.round(rand(30, 80) * 100) / 100,
    vendor: 'QuickLube Service Center',
    performedBy: createdBy,
  });
  summary.maintenanceRecords += 1;
};

const notifyAdmins = async (users, company, alert) => {
  for (const user of users) {
    await Notification.create({
      user: user._id,
      company: company._id,
      alert: alert._id,
      channel: 'in_app',
      status: 'sent',
      sentAt: alert.createdAt,
    });
    await Notification.create({
      user: user._id,
      company: company._id,
      alert: alert._id,
      channel: 'email',
      status: 'sent',
      sentAt: alert.createdAt,
    });
    summary.notifications += 2;
  }
};

const run = async () => {
  await mongoose.connect(env.mongoUri);
  console.log(`Connected to ${mongoose.connection.name} — seeding ${COMPANY_DEFS.length} companies (run tag ${RUN_TAG})...`);

  for (let i = 0; i < COMPANY_DEFS.length; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await seedCompany(COMPANY_DEFS[i], i + 1);
    summary.companies += 1;
    console.log(`  seeded company ${i + 1}/${COMPANY_DEFS.length}: ${COMPANY_DEFS[i].name}`);
  }

  console.log('\n=== Seed summary ===');
  console.table(summary);

  console.log('\n=== Login credentials (password for all: Passw0rd123) ===');
  console.table(credentials.map(({ company, role, email }) => ({ company, role, email })));

  await mongoose.disconnect();
  console.log('\nDone.');
};

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
