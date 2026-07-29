const mongoose = require('mongoose');
const Vehicle = require('../models/vehicle.model');
const Device = require('../models/device.model');
const Trip = require('../models/trip.model');
const FuelEvent = require('../models/fuelEvent.model');
const TheftAlert = require('../models/theftAlert.model');
const Alert = require('../models/alert.model');
const MaintenanceSchedule = require('../models/maintenanceSchedule.model');
const telemetryRepository = require('../repositories/telemetry.repository');
const settingsService = require('./settings.service');
const ApiError = require('../utils/ApiError');
const { startOfDayInTimezone, formatDateKeyInTimezone } = require('../utils/timezone');
const { ROLES } = require('../constants/roles');
const { VEHICLE_STATUS_VALUES } = require('../constants/vehicleStatus');
const { TRIP_STATUSES } = require('../constants/tripManagement');
const { THEFT_ALERT_STATUSES } = require('../constants/theftAlert');
const { FUEL_EVENT_TYPES } = require('../constants/fuelMonitoring');
const { ALERT_STATUSES } = require('../constants/alert');
const { MAINTENANCE_SCHEDULE_STATUSES } = require('../constants/maintenance');
const { DASHBOARD_ONLINE_THRESHOLD_MINUTES, DEFAULT_TRENDS_DAYS } = require('../constants/dashboard');

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Same resolveCompanyId pattern as every other module — no repository layer
 * here either, same reasoning as Module 18's report.service.js: these are
 * one-off aggregations/compositions over existing collections, not reusable
 * CRUD queries.
 */
const resolveCompanyId = (query, requester) => {
  if (requester.role === ROLES.SUPER_ADMIN) {
    if (!query.company) throw ApiError.badRequest('company is required when viewing the dashboard as super_admin');
    return query.company;
  }
  if (!requester.company) throw ApiError.badRequest('You must create your company before viewing the dashboard');
  return requester.company;
};

const getOverview = async (query, requester) => {
  const companyId = resolveCompanyId(query, requester);
  const match = { company: new mongoose.Types.ObjectId(companyId) };
  const now = new Date();
  // Module 21: "today" follows the company's configured timezone (default
  // UTC) instead of always being the UTC calendar day.
  const { timezone } = await settingsService.getEffectiveSettings(companyId);
  const todayStart = startOfDayInTimezone(now, timezone);
  const onlineCutoff = new Date(now.getTime() - DASHBOARD_ONLINE_THRESHOLD_MINUTES * MINUTE_MS);

  const [
    vehicleStatusRows,
    inProgressVehicleIds,
    installedDeviceCount,
    latestReadings,
    unreadAlertCount,
    todayAlertCount,
    todayTripRow,
    todayFuelRows,
    openTheftCount,
    dueMaintenanceCount,
  ] = await Promise.all([
    Vehicle.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Trip.find({ ...match, status: TRIP_STATUSES.IN_PROGRESS }).distinct('vehicle'),
    Device.countDocuments({ ...match, vehicle: { $ne: null } }),
    telemetryRepository.findLatestPerVehicle(match),
    Alert.countDocuments({ ...match, status: ALERT_STATUSES.UNREAD }),
    Alert.countDocuments({ ...match, createdAt: { $gte: todayStart } }),
    Trip.aggregate([
      { $match: { ...match, startTime: { $gte: todayStart } } },
      { $group: { _id: null, count: { $sum: 1 }, totalDistanceKm: { $sum: { $ifNull: ['$distanceKm', 0] } } } },
    ]),
    FuelEvent.aggregate([
      { $match: { ...match, detectedAt: { $gte: todayStart } } },
      { $group: { _id: '$type', totalLiters: { $sum: { $abs: '$changeLiters' } } } },
    ]),
    TheftAlert.countDocuments({ ...match, status: THEFT_ALERT_STATUSES.OPEN }),
    MaintenanceSchedule.countDocuments({ ...match, status: MAINTENANCE_SCHEDULE_STATUSES.ACTIVE, dueAlertedAt: { $ne: null } }),
  ]);

  const vehiclesByStatus = {};
  VEHICLE_STATUS_VALUES.forEach((status) => {
    vehiclesByStatus[status] = 0;
  });
  vehicleStatusRows.forEach((row) => {
    vehiclesByStatus[row._id] = row.count;
  });
  const vehiclesTotal = Object.values(vehiclesByStatus).reduce((sum, n) => sum + n, 0);
  const onTripCount = inProgressVehicleIds.length;

  // Derived from the latest reading, same state-inference philosophy as
  // Trip/GeofenceEvent — not a stored heartbeat field on Device.
  const onlineCount = latestReadings.filter((r) => r.timestamp && r.timestamp >= onlineCutoff).length;

  const todayTrip = todayTripRow[0] || { count: 0, totalDistanceKm: 0 };
  const refuel = todayFuelRows.find((r) => r._id === FUEL_EVENT_TYPES.REFUEL) || { totalLiters: 0 };
  const drop = todayFuelRows.find((r) => r._id === FUEL_EVENT_TYPES.DROP) || { totalLiters: 0 };

  return {
    generatedAt: now,
    vehicles: {
      ...vehiclesByStatus,
      total: vehiclesTotal,
      onTrip: onTripCount,
      idle: Math.max(vehiclesTotal - onTripCount, 0),
    },
    devices: {
      installed: installedDeviceCount,
      online: onlineCount,
      offline: Math.max(installedDeviceCount - onlineCount, 0),
    },
    alerts: { unread: unreadAlertCount, today: todayAlertCount },
    today: {
      tripCount: todayTrip.count,
      distanceKm: Math.round(todayTrip.totalDistanceKm * 100) / 100,
      refuelLiters: Math.round(refuel.totalLiters * 100) / 100,
      dropLiters: Math.round(drop.totalLiters * 100) / 100,
    },
    theft: { openCount: openTheftCount },
    maintenance: { dueCount: dueMaintenanceCount },
  };
};

const getTrends = async (query, requester) => {
  const companyId = resolveCompanyId(query, requester);
  const match = { company: new mongoose.Types.ObjectId(companyId) };
  const days = query.days || DEFAULT_TRENDS_DAYS;
  // Module 21: day buckets follow the company's configured timezone
  // (default UTC) instead of always splitting at UTC midnight.
  const { timezone } = await settingsService.getEffectiveSettings(companyId);

  const todayStart = startOfDayInTimezone(new Date(), timezone);
  const to = new Date(todayStart.getTime() + DAY_MS); // exclusive end (tomorrow's local midnight) so today is fully included
  const from = new Date(to.getTime() - days * DAY_MS);

  const dayKey = (field) => ({ $dateToString: { format: '%Y-%m-%d', date: `$${field}`, timezone } });

  const [tripRows, fuelRows, alertRows] = await Promise.all([
    Trip.aggregate([
      { $match: { ...match, startTime: { $gte: from, $lt: to } } },
      {
        $group: {
          _id: dayKey('startTime'),
          tripCount: { $sum: 1 },
          distanceKm: { $sum: { $ifNull: ['$distanceKm', 0] } },
        },
      },
    ]),
    FuelEvent.aggregate([
      { $match: { ...match, detectedAt: { $gte: from, $lt: to }, type: FUEL_EVENT_TYPES.DROP } },
      { $group: { _id: dayKey('detectedAt'), fuelConsumedLiters: { $sum: { $abs: '$changeLiters' } } } },
    ]),
    Alert.aggregate([
      { $match: { ...match, createdAt: { $gte: from, $lt: to } } },
      { $group: { _id: dayKey('createdAt'), alertCount: { $sum: 1 } } },
    ]),
  ]);

  const byDate = {};
  for (let i = 0; i < days; i += 1) {
    const key = formatDateKeyInTimezone(new Date(from.getTime() + i * DAY_MS), timezone);
    byDate[key] = { date: key, tripCount: 0, distanceKm: 0, fuelConsumedLiters: 0, alertCount: 0 };
  }
  tripRows.forEach((row) => {
    if (byDate[row._id]) {
      byDate[row._id].tripCount = row.tripCount;
      byDate[row._id].distanceKm = Math.round(row.distanceKm * 100) / 100;
    }
  });
  fuelRows.forEach((row) => {
    if (byDate[row._id]) byDate[row._id].fuelConsumedLiters = Math.round(row.fuelConsumedLiters * 100) / 100;
  });
  alertRows.forEach((row) => {
    if (byDate[row._id]) byDate[row._id].alertCount = row.alertCount;
  });

  return { days, from, to: new Date(to.getTime() - 1), series: Object.values(byDate) };
};

/**
 * Composes four otherwise-separate calls (GPS's current location, Fuel's
 * current level, Trip's in-progress check, Maintenance's due flag) into one
 * dashboard-grid row per vehicle. Unpaginated — same reasoning as GPS's
 * getFleetLocations: per-company fleet size is bounded.
 */
const getVehiclesOverview = async (query, requester) => {
  const companyId = resolveCompanyId(query, requester);
  const match = { company: new mongoose.Types.ObjectId(companyId) };
  const now = new Date();
  const onlineCutoff = new Date(now.getTime() - DASHBOARD_ONLINE_THRESHOLD_MINUTES * MINUTE_MS);

  const [vehicles, latestReadings, inProgressTrips, dueVehicleIds] = await Promise.all([
    Vehicle.find(match).select('registrationNumber make model status'),
    telemetryRepository.findLatestPerVehicle(match),
    Trip.find({ ...match, status: TRIP_STATUSES.IN_PROGRESS }).select('vehicle startTime'),
    MaintenanceSchedule.find({
      ...match,
      status: MAINTENANCE_SCHEDULE_STATUSES.ACTIVE,
      dueAlertedAt: { $ne: null },
    }).distinct('vehicle'),
  ]);

  const readingByVehicle = new Map(latestReadings.map((r) => [r.vehicle.toString(), r]));
  const tripByVehicle = new Map(inProgressTrips.map((t) => [t.vehicle.toString(), t]));
  const dueVehicleIdSet = new Set(dueVehicleIds.map((id) => id.toString()));

  return vehicles.map((vehicle) => {
    const idKey = vehicle._id.toString();
    const reading = readingByVehicle.get(idKey);
    const trip = tripByVehicle.get(idKey);

    return {
      vehicle: vehicle._id,
      registrationNumber: vehicle.registrationNumber,
      make: vehicle.make,
      model: vehicle.model,
      status: vehicle.status,
      onTrip: Boolean(trip),
      tripStartedAt: trip ? trip.startTime : null,
      location: reading ? reading.location : null,
      fuelLevel: reading ? reading.fuelLevel : null,
      lastReadingAt: reading ? reading.timestamp : null,
      online: Boolean(reading && reading.timestamp && reading.timestamp >= onlineCutoff),
      maintenanceDue: dueVehicleIdSet.has(idKey),
    };
  });
};

module.exports = { getOverview, getTrends, getVehiclesOverview };
