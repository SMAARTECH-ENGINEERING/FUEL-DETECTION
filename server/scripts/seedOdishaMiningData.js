/**
 * Bulk seed: India / Odisha mining-logistics context — additional to (not a
 * replacement for) scripts/seedBulkData.js. Same approach: writes directly
 * to the Mongoose models into whatever database MONGO_URI in .env points
 * at, since FuelEvent/TheftAlert/Trip/Alert/Notification records are
 * constructed directly here rather than actually detected.
 *
 * Fleet: tipper/dumper trucks hauling iron ore and coal between mine heads,
 * crusher plants, and rail sidings across Odisha's mining belt (Joda-Barbil,
 * Keonjhar, Sundargarh, Talcher-Angul).
 *
 * Run with: node scripts/seedOdishaMiningData.js
 * Safe to re-run: unique run-tagged emails/registration numbers each time,
 * only ever adds new companies.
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
const RUN_TAG = Date.now().toString(36);

const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const daysAgo = (n) => new Date(Date.now() - n * DAY_MS);

// Real Odisha mining-belt locations — each company's depot/crusher-plant origin.
const COMPANY_DEFS = [
  {
    name: `Kalinga Ore Movers ${RUN_TAG}`,
    rtoCode: 'OD11', // Keonjhar RTO
    origin: { lat: 22.0167, lng: 85.4667 }, // Joda, iron ore belt
    mineral: 'iron ore',
  },
  {
    name: `Mahanadi Coalfield Logistics ${RUN_TAG}`,
    rtoCode: 'OD25', // Angul RTO
    origin: { lat: 20.95, lng: 85.2167 }, // Talcher, coal belt
    mineral: 'coal',
  },
  {
    name: `Sundargarh Mineral Transport ${RUN_TAG}`,
    rtoCode: 'OD15', // Sundargarh RTO
    origin: { lat: 22.2604, lng: 84.8536 }, // Rourkela
    mineral: 'chromite',
  },
];

const TRUCK_MODELS = [
  { make: 'Tata', model: 'LPT 3118 Tipper', fuelType: 'diesel', tank: 300 },
  { make: 'Ashok Leyland', model: '2518 IL Tipper', fuelType: 'diesel', tank: 280 },
  { make: 'BharatBenz', model: '3128C Tipper', fuelType: 'diesel', tank: 320 },
  { make: 'Eicher', model: 'Pro 6031 Tipper', fuelType: 'diesel', tank: 250 },
];

// Odia given/family names for realistic admin/fleet-manager/driver identities.
const FIRST_NAMES = ['Debasish', 'Snehalata', 'Bikram', 'Ranjan', 'Bimal', 'Ajit', 'Prakash', 'Sanjay', 'Manoj', 'Rashmita', 'Suresh', 'Anita'];
const LAST_NAMES = ['Mohanty', 'Nayak', 'Patra', 'Sahoo', 'Rout', 'Behera', 'Jena', 'Swain', 'Panda', 'Das', 'Pradhan', 'Dash'];
const usedNames = new Set();
const indianName = () => {
  let name;
  do {
    name = `${FIRST_NAMES[randInt(0, FIRST_NAMES.length - 1)]} ${LAST_NAMES[randInt(0, LAST_NAMES.length - 1)]}`;
  } while (usedNames.has(name));
  usedNames.add(name);
  return name;
};
const indianPhone = () => `+91-${randInt(70000, 99999)}${randInt(10000, 99999)}`;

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

/** Out-and-back haul between the mine-head origin and a crusher plant/rail siding. */
const jitterPosition = (origin, spreadKm, progress) => {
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
  const password = 'Passw0rd123';
  const adminName = indianName();
  const adminEmail = `admin${index}.${RUN_TAG}@example.com`;

  const admin = await User.create({
    name: adminName,
    email: adminEmail,
    password,
    role: ROLES.COMPANY_ADMIN,
    phone: indianPhone(),
    isActive: true,
  });

  const company = await Company.create({
    name: def.name,
    email: `contact@${def.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}.example.com`,
    phone: indianPhone(),
    registrationNumber: `CIN-${def.rtoCode}-${RUN_TAG}`.toUpperCase(),
    industry: 'Mining & Mineral Logistics',
    address: {
      street: `Plot ${randInt(10, 400)}, Industrial Estate`,
      city: def.rtoCode === 'OD11' ? 'Keonjhar' : def.rtoCode === 'OD25' ? 'Angul' : 'Sundargarh',
      state: 'Odisha',
      country: 'India',
      postalCode: `7${randInt(50000, 59999)}`,
    },
    createdBy: admin._id,
  });
  admin.company = company._id;
  await admin.save({ validateBeforeSave: false });

  await Subscription.create({
    company: company._id,
    plan: SUBSCRIPTION_PLANS.STARTER,
    status: SUBSCRIPTION_STATUSES.TRIALING,
    trialEndsAt: new Date(Date.now() + 14 * DAY_MS),
  });
  summary.subscriptions += 1;

  const fleetManagerName = indianName();
  const fleetManagerEmail = `fleetmanager${index}.${RUN_TAG}@example.com`;
  const fleetManager = await User.create({
    name: fleetManagerName,
    email: fleetManagerEmail,
    password,
    role: ROLES.FLEET_MANAGER,
    company: company._id,
    phone: indianPhone(),
    isActive: true,
  });

  const viewerName = indianName();
  const viewerEmail = `viewer${index}.${RUN_TAG}@example.com`;
  await User.create({
    name: viewerName,
    email: viewerEmail,
    password,
    role: ROLES.VIEWER,
    company: company._id,
    phone: indianPhone(),
    isActive: true,
  });
  summary.users += 3;
  credentials.push({ company: company.name, role: 'company_admin', email: adminEmail, password });
  credentials.push({ company: company.name, role: 'fleet_manager', email: fleetManagerEmail, password });
  credentials.push({ company: company.name, role: 'viewer', email: viewerEmail, password });

  // Three drivers per mining company — tipper haulage runs multiple shifts.
  const driverUsers = [];
  for (let d = 0; d < 3; d += 1) {
    const driverName = indianName();
    const driverEmail = `driver${index}_${d}.${RUN_TAG}@example.com`;
    const driverUser = await User.create({
      name: driverName,
      email: driverEmail,
      password,
      role: ROLES.DRIVER,
      company: company._id,
      phone: indianPhone(),
      isActive: true,
    });
    await Driver.create({
      user: driverUser._id,
      company: company._id,
      licenseNumber: `OD${def.rtoCode.slice(2)}${RUN_TAG}${d}`.toUpperCase(),
      licenseExpiry: new Date(Date.now() + 365 * DAY_MS),
      status: 'active',
    });
    driverUsers.push(driverUser);
    credentials.push({ company: company.name, role: 'driver', email: driverEmail, password });
    summary.users += 1;
    summary.drivers += 1;
  }

  // --- Tipper trucks + devices ---
  const vehicles = [];
  for (let v = 0; v < 5; v += 1) {
    const spec = TRUCK_MODELS[v % TRUCK_MODELS.length];
    const vehicle = await Vehicle.create({
      company: company._id,
      registrationNumber: `${def.rtoCode}${String(randInt(1, 99)).padStart(2, '0')}${['A', 'B', 'C'][v % 3]}${RUN_TAG.slice(-3)}`.toUpperCase(),
      make: spec.make,
      model: spec.model,
      year: randInt(2019, 2024),
      fuelType: spec.fuelType,
      fuelTankCapacity: spec.tank,
      odometerReading: randInt(80000, 220000), // heavy mining-haul duty cycles rack up km fast
      status: 'active',
      assignedDriver: v < driverUsers.length ? (await Driver.findOne({ user: driverUsers[v]._id }))._id : null,
    });
    vehicles.push(vehicle);
    summary.vehicles += 1;

    const device = await Device.create({
      company: company._id,
      vehicle: vehicle._id,
      deviceType: 'combined',
      serialNumber: `SN-${def.rtoCode}-${index}${v}-${RUN_TAG}`,
      status: 'active',
      installedAt: daysAgo(25),
    });
    summary.devices += 1;

    // eslint-disable-next-line no-await-in-loop
    await seedVehicleHistory({ company, vehicle, device, origin: def.origin, vehicleIndex: v, mineral: def.mineral });
  }

  // --- Geofence around the mine-head / weighbridge ---
  const geofence = await Geofence.create({
    company: company._id,
    name: `${def.name.split(' ')[0]} Weighbridge Zone`,
    type: 'circle',
    center: def.origin,
    radiusKm: 3,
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
    location: jitterPosition(def.origin, 25, 0.3),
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
    title: `Vehicle entered "${geofence.name}"`,
    message: `The vehicle returned to the ${geofence.name.toLowerCase()}.`,
    status: 'unread',
    createdAt: daysAgo(2),
  });
  summary.alerts += 1;
  await notifyAdmins([admin, fleetManager], company, geofenceAlert);

  return { company, admin, fleetManager, vehicles };
};

const seedVehicleHistory = async ({ company, vehicle, device, origin, vehicleIndex, mineral }) => {
  // Mining haul routes run longer distances (mine -> crusher/siding, ~15-40km
  // one-way) and near-continuous multi-shift operation — every 2 hours.
  const readings = [];
  const totalHours = 14 * 24;
  let fuelLevel = randInt(65, 95);
  let odometer = vehicle.odometerReading;
  let refueledAt = null;

  for (let h = totalHours; h >= 0; h -= 2) {
    const timestamp = new Date(Date.now() - h * HOUR_MS);
    const shiftProgress = (h % 12) / 12; // two ~12h shifts/day, near-continuous haulage
    const isHauling = shiftProgress > 0.05 && shiftProgress < 0.95;
    const location = isHauling ? jitterPosition(origin, 20 + vehicleIndex * 4, shiftProgress) : origin;
    const speed = isHauling ? randInt(15, 55) : 0; // haul roads are slower than highway

    if (isHauling) odometer += randInt(5, 15); // heavy loaded trucks, higher per-reading distance

    // Loaded diesel tippers burn fuel faster than light vehicles.
    if (isHauling) fuelLevel = Math.max(fuelLevel - rand(0.8, 2.5), 5);
    if (h === Math.round(totalHours * 0.6) && fuelLevel < 55) {
      fuelLevel = randInt(90, 99);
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
      engineStatus: isHauling ? 'on' : 'off',
      batteryLevel: randInt(65, 100),
    });
  }

  await Telemetry.insertMany(readings);
  summary.telemetry += readings.length;
  vehicle.odometerReading = odometer;
  await vehicle.save({ validateBeforeSave: false });

  // --- Completed haul trips (mine-head <-> crusher/siding) ---
  const tripCount = randInt(5, 9); // multi-shift haulage means more trips/day than a normal fleet
  for (let t = 0; t < tripCount; t += 1) {
    const startTime = daysAgo(randInt(1, 13));
    const durationMin = randInt(30, 75);
    const distanceKm = Math.round(rand(15, 45) * 10) / 10;
    await Trip.create({
      company: company._id,
      vehicle: vehicle._id,
      status: 'completed',
      startTime,
      endTime: new Date(startTime.getTime() + durationMin * 60 * 1000),
      startLocation: origin,
      endLocation: jitterPosition(origin, 25, 0.5),
      startOdometer: odometer - distanceKm,
      endOdometer: odometer,
      lastMovementAt: new Date(startTime.getTime() + durationMin * 60 * 1000),
      lastMovementLocation: origin,
      lastMovementOdometer: odometer,
      distanceKm,
      maxSpeed: randInt(40, 65),
      avgSpeed: randInt(20, 40),
      durationSeconds: durationMin * 60,
    });
    summary.trips += 1;
  }

  if (refueledAt) {
    await FuelEvent.create({
      vehicle: vehicle._id,
      company: company._id,
      type: 'refuel',
      previousLevel: 45,
      currentLevel: 95,
      changePercent: 50,
      changeLiters: Math.round((50 / 100) * vehicle.fuelTankCapacity),
      previousTimestamp: new Date(refueledAt.getTime() - HOUR_MS),
      currentTimestamp: refueledAt,
      detectedAt: refueledAt,
    });
    summary.fuelEvents += 1;
  }

  // Vehicle 0 per company: a real theft-relevant drop, framed as siphoning at
  // the weighbridge halt — a well-known risk pattern for mining haul fleets.
  if (vehicleIndex === 0) {
    const dropAt = daysAgo(4);
    const dropEvent = await FuelEvent.create({
      vehicle: vehicle._id,
      company: company._id,
      type: 'drop',
      previousLevel: 82,
      currentLevel: 48,
      changePercent: -34,
      changeLiters: -Math.round((34 / 100) * vehicle.fuelTankCapacity),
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
      dropPercent: 34,
      dropLiters: Math.round((34 / 100) * vehicle.fuelTankCapacity),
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
      message: `A 34% fuel drop (${theftAlert.dropLiters}L) was detected while the vehicle was stationary at the weighbridge halt.`,
      status: 'unread',
      createdAt: dropAt,
    });
    summary.alerts += 1;

    const admins = await User.find({ company: company._id, role: { $in: [ROLES.COMPANY_ADMIN, ROLES.FLEET_MANAGER] } });
    await notifyAdmins(admins, company, alert);
  }

  // --- Maintenance: mining tippers need far more frequent servicing ---
  const createdBy = (await User.findOne({ company: company._id, role: ROLES.COMPANY_ADMIN }))._id;
  const dueAlready = vehicleIndex % 2 === 0;
  const schedule = await MaintenanceSchedule.create({
    company: company._id,
    vehicle: vehicle._id,
    type: 'oil_change',
    intervalKm: 5000, // shorter interval — off-road haulage, heavy loads
    lastServiceOdometer: odometer - (dueAlready ? 5300 : 2200),
    lastServiceDate: daysAgo(45),
    nextDueOdometer: odometer - (dueAlready ? 5300 : 2200) + 5000,
    dueAlertedAt: dueAlready ? daysAgo(1) : null,
    createdBy,
  });
  summary.maintenanceSchedules += 1;

  if (dueAlready) {
    await Alert.create({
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

  // Mineral-specific note in the maintenance record — ore/coal dust is hard on filters/brakes.
  await MaintenanceRecord.create({
    company: company._id,
    vehicle: vehicle._id,
    type: 'brake_service',
    serviceDate: daysAgo(20),
    odometerAtService: odometer - 1500,
    cost: Math.round(rand(4500, 12000) * 100) / 100, // INR
    vendor: 'Odisha Heavy Vehicle Service Centre',
    notes: `Brake pads and air filter replaced — heavy ${mineral} dust exposure on haul route.`,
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
  console.log(`Connected to ${mongoose.connection.name} — seeding ${COMPANY_DEFS.length} Odisha mining-logistics companies (run tag ${RUN_TAG})...`);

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
