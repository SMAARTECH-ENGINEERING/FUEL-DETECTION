const mongoose = require('mongoose');
const Vehicle = require('../models/vehicle.model');
const Trip = require('../models/trip.model');
const FuelEvent = require('../models/fuelEvent.model');
const TheftAlert = require('../models/theftAlert.model');
const MaintenanceRecord = require('../models/maintenanceRecord.model');
const MaintenanceSchedule = require('../models/maintenanceSchedule.model');
const Alert = require('../models/alert.model');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');
const { VEHICLE_STATUS_VALUES } = require('../constants/vehicleStatus');
const { FUEL_EVENT_TYPES } = require('../constants/fuelMonitoring');
const { THEFT_ALERT_STATUS_VALUES, THEFT_ALERT_SEVERITY_VALUES } = require('../constants/theftAlert');
const { ALERT_TYPE_VALUES, ALERT_SEVERITY_VALUES, ALERT_STATUS_VALUES } = require('../constants/alert');
const { MAINTENANCE_TYPE_VALUES } = require('../constants/maintenance');
const { DEFAULT_REPORT_RANGE_DAYS } = require('../constants/report');

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * No repository layer for this module by design — these are one-off
 * aggregation pipelines, not reusable CRUD queries, so wrapping each in a
 * repository function would be pure indirection. resolveScope() is the one
 * piece every report shares: company/vehicle scoping (same resolveCompanyId
 * pattern as every other module) plus the default 30-day trailing window so
 * an omitted date range can't trigger an unbounded scan.
 */
const resolveScope = (query, requester) => {
  let companyId;
  if (requester.role === ROLES.SUPER_ADMIN) {
    if (!query.company) throw ApiError.badRequest('company is required when generating a report as super_admin');
    companyId = query.company;
  } else {
    if (!requester.company) throw ApiError.badRequest('You must create your company before generating reports');
    companyId = requester.company;
  }

  const to = query.to ? new Date(query.to) : new Date();
  const from = query.from ? new Date(query.from) : new Date(to.getTime() - DEFAULT_REPORT_RANGE_DAYS * DAY_MS);

  const match = { company: new mongoose.Types.ObjectId(companyId) };
  if (query.vehicle) match.vehicle = new mongoose.Types.ObjectId(query.vehicle);

  return { from, to, match };
};

const withDateRange = (match, field, from, to) => ({ ...match, [field]: { $gte: from, $lte: to } });

const zeroFillByKey = (rows, allKeys) => {
  const result = {};
  allKeys.forEach((key) => {
    result[key] = 0;
  });
  rows.forEach((row) => {
    result[row._id] = row.count;
  });
  return result;
};

const attachVehicleLookup = [
  { $lookup: { from: 'vehicles', localField: '_id', foreignField: '_id', as: 'vehicleInfo' } },
  { $unwind: '$vehicleInfo' },
];

const getTripsReport = async (query, requester) => {
  const { from, to, match } = resolveScope(query, requester);
  const dateMatch = withDateRange(match, 'startTime', from, to);

  const [summaryRows, byVehicleRows] = await Promise.all([
    Trip.aggregate([
      { $match: dateMatch },
      {
        $group: {
          _id: null,
          tripCount: { $sum: 1 },
          totalDistanceKm: { $sum: { $ifNull: ['$distanceKm', 0] } },
          totalDurationSeconds: { $sum: { $ifNull: ['$durationSeconds', 0] } },
          maxSpeedKmh: { $max: '$maxSpeed' },
        },
      },
    ]),
    Trip.aggregate([
      { $match: dateMatch },
      {
        $group: {
          _id: '$vehicle',
          tripCount: { $sum: 1 },
          totalDistanceKm: { $sum: { $ifNull: ['$distanceKm', 0] } },
          totalDurationSeconds: { $sum: { $ifNull: ['$durationSeconds', 0] } },
        },
      },
      ...attachVehicleLookup,
      {
        $project: {
          _id: 0,
          vehicle: '$_id',
          registrationNumber: '$vehicleInfo.registrationNumber',
          tripCount: 1,
          totalDistanceKm: { $round: ['$totalDistanceKm', 2] },
          totalDurationHours: { $round: [{ $divide: ['$totalDurationSeconds', 3600] }, 2] },
        },
      },
      { $sort: { totalDistanceKm: -1 } },
    ]),
  ]);

  const s = summaryRows[0] || { tripCount: 0, totalDistanceKm: 0, totalDurationSeconds: 0, maxSpeedKmh: 0 };
  const summary = {
    tripCount: s.tripCount,
    totalDistanceKm: Math.round(s.totalDistanceKm * 100) / 100,
    totalDurationHours: Math.round((s.totalDurationSeconds / 3600) * 100) / 100,
    maxSpeedKmh: s.maxSpeedKmh || 0,
  };

  return { period: { from, to }, summary, byVehicle: byVehicleRows, csvRows: byVehicleRows };
};

const getFuelReport = async (query, requester) => {
  const { from, to, match } = resolveScope(query, requester);
  const dateMatch = withDateRange(match, 'detectedAt', from, to);

  const [byTypeRows, byVehicleRows] = await Promise.all([
    FuelEvent.aggregate([
      { $match: dateMatch },
      { $group: { _id: '$type', count: { $sum: 1 }, totalLiters: { $sum: { $abs: '$changeLiters' } } } },
    ]),
    FuelEvent.aggregate([
      { $match: dateMatch },
      {
        $group: {
          _id: '$vehicle',
          refuelCount: { $sum: { $cond: [{ $eq: ['$type', FUEL_EVENT_TYPES.REFUEL] }, 1, 0] } },
          refuelLiters: {
            $sum: { $cond: [{ $eq: ['$type', FUEL_EVENT_TYPES.REFUEL] }, { $abs: '$changeLiters' }, 0] },
          },
          dropCount: { $sum: { $cond: [{ $eq: ['$type', FUEL_EVENT_TYPES.DROP] }, 1, 0] } },
          dropLiters: { $sum: { $cond: [{ $eq: ['$type', FUEL_EVENT_TYPES.DROP] }, { $abs: '$changeLiters' }, 0] } },
        },
      },
      ...attachVehicleLookup,
      {
        $project: {
          _id: 0,
          vehicle: '$_id',
          registrationNumber: '$vehicleInfo.registrationNumber',
          refuelCount: 1,
          refuelLiters: { $round: ['$refuelLiters', 2] },
          dropCount: 1,
          dropLiters: { $round: ['$dropLiters', 2] },
        },
      },
      { $sort: { dropLiters: -1 } },
    ]),
  ]);

  const refuel = byTypeRows.find((r) => r._id === FUEL_EVENT_TYPES.REFUEL) || { count: 0, totalLiters: 0 };
  const drop = byTypeRows.find((r) => r._id === FUEL_EVENT_TYPES.DROP) || { count: 0, totalLiters: 0 };
  const summary = {
    refuelCount: refuel.count,
    refuelLiters: Math.round(refuel.totalLiters * 100) / 100,
    dropCount: drop.count,
    dropLiters: Math.round(drop.totalLiters * 100) / 100,
    netChangeLiters: Math.round((refuel.totalLiters - drop.totalLiters) * 100) / 100,
  };

  return { period: { from, to }, summary, byVehicle: byVehicleRows, csvRows: byVehicleRows };
};

const getTheftReport = async (query, requester) => {
  const { from, to, match } = resolveScope(query, requester);
  const dateMatch = withDateRange(match, 'detectedAt', from, to);

  const [totalsRow, bySeverityRows, byStatusRows, byVehicleRows] = await Promise.all([
    TheftAlert.aggregate([
      { $match: dateMatch },
      { $group: { _id: null, count: { $sum: 1 }, totalDropLiters: { $sum: '$dropLiters' } } },
    ]),
    TheftAlert.aggregate([{ $match: dateMatch }, { $group: { _id: '$severity', count: { $sum: 1 } } }]),
    TheftAlert.aggregate([{ $match: dateMatch }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    TheftAlert.aggregate([
      { $match: dateMatch },
      { $group: { _id: '$vehicle', count: { $sum: 1 }, totalDropLiters: { $sum: '$dropLiters' } } },
      ...attachVehicleLookup,
      {
        $project: {
          _id: 0,
          vehicle: '$_id',
          registrationNumber: '$vehicleInfo.registrationNumber',
          count: 1,
          totalDropLiters: { $round: ['$totalDropLiters', 2] },
        },
      },
      { $sort: { totalDropLiters: -1 } },
    ]),
  ]);

  const totals = totalsRow[0] || { count: 0, totalDropLiters: 0 };
  const summary = {
    totalAlerts: totals.count,
    totalDropLiters: Math.round(totals.totalDropLiters * 100) / 100,
    bySeverity: zeroFillByKey(bySeverityRows, THEFT_ALERT_SEVERITY_VALUES),
    byStatus: zeroFillByKey(byStatusRows, THEFT_ALERT_STATUS_VALUES),
  };

  return { period: { from, to }, summary, byVehicle: byVehicleRows, csvRows: byVehicleRows };
};

const getMaintenanceReport = async (query, requester) => {
  const { from, to, match } = resolveScope(query, requester);
  const dateMatch = withDateRange(match, 'serviceDate', from, to);

  const [totalsRow, byTypeRows, byVehicleRows, dueSchedules] = await Promise.all([
    MaintenanceRecord.aggregate([
      { $match: dateMatch },
      { $group: { _id: null, count: { $sum: 1 }, totalCost: { $sum: { $ifNull: ['$cost', 0] } } } },
    ]),
    MaintenanceRecord.aggregate([{ $match: dateMatch }, { $group: { _id: '$type', count: { $sum: 1 } } }]),
    MaintenanceRecord.aggregate([
      { $match: dateMatch },
      { $group: { _id: '$vehicle', count: { $sum: 1 }, totalCost: { $sum: { $ifNull: ['$cost', 0] } } } },
      ...attachVehicleLookup,
      {
        $project: {
          _id: 0,
          vehicle: '$_id',
          registrationNumber: '$vehicleInfo.registrationNumber',
          count: 1,
          totalCost: { $round: ['$totalCost', 2] },
        },
      },
      { $sort: { totalCost: -1 } },
    ]),
    // Live snapshot, not date-bounded — "currently due" isn't a historical
    // fact, it's the schedule's real-time state (same field the real
    // detector in maintenanceSchedule.service.js maintains).
    MaintenanceSchedule.find({ ...match, status: 'active', dueAlertedAt: { $ne: null } }).select(
      'vehicle type dueAlertedAt nextDueOdometer nextDueDate'
    ),
  ]);

  const totals = totalsRow[0] || { count: 0, totalCost: 0 };
  const completed = {
    count: totals.count,
    totalCost: Math.round(totals.totalCost * 100) / 100,
    byType: zeroFillByKey(byTypeRows, MAINTENANCE_TYPE_VALUES),
  };

  return {
    period: { from, to },
    completed,
    due: { count: dueSchedules.length, schedules: dueSchedules },
    byVehicle: byVehicleRows,
    csvRows: byVehicleRows,
  };
};

const getAlertsReport = async (query, requester) => {
  const { from, to, match } = resolveScope(query, requester);
  const dateMatch = withDateRange(match, 'createdAt', from, to);

  const [totalRow, byTypeRows, bySeverityRows, byStatusRows, byVehicleRows] = await Promise.all([
    Alert.aggregate([{ $match: dateMatch }, { $group: { _id: null, count: { $sum: 1 } } }]),
    Alert.aggregate([{ $match: dateMatch }, { $group: { _id: '$type', count: { $sum: 1 } } }]),
    Alert.aggregate([{ $match: dateMatch }, { $group: { _id: '$severity', count: { $sum: 1 } } }]),
    Alert.aggregate([{ $match: dateMatch }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Alert.aggregate([
      { $match: { ...dateMatch, vehicle: { $ne: null } } },
      { $group: { _id: '$vehicle', count: { $sum: 1 } } },
      ...attachVehicleLookup,
      { $project: { _id: 0, vehicle: '$_id', registrationNumber: '$vehicleInfo.registrationNumber', count: 1 } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const summary = {
    total: (totalRow[0] || { count: 0 }).count,
    byType: zeroFillByKey(byTypeRows, ALERT_TYPE_VALUES),
    bySeverity: zeroFillByKey(bySeverityRows, ALERT_SEVERITY_VALUES),
    byStatus: zeroFillByKey(byStatusRows, ALERT_STATUS_VALUES),
  };

  return { period: { from, to }, summary, byVehicle: byVehicleRows, csvRows: byVehicleRows };
};

const getFleetSummaryReport = async (query, requester) => {
  const { from, to, match } = resolveScope(query, requester);

  const [
    vehicleStatusRows,
    tripTotals,
    fuelByType,
    theftTotals,
    maintenanceTotals,
    dueScheduleCount,
    alertTotals,
  ] = await Promise.all([
    Vehicle.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Trip.aggregate([
      { $match: withDateRange(match, 'startTime', from, to) },
      { $group: { _id: null, count: { $sum: 1 }, totalDistanceKm: { $sum: { $ifNull: ['$distanceKm', 0] } } } },
    ]),
    FuelEvent.aggregate([
      { $match: withDateRange(match, 'detectedAt', from, to) },
      { $group: { _id: '$type', count: { $sum: 1 }, totalLiters: { $sum: { $abs: '$changeLiters' } } } },
    ]),
    TheftAlert.aggregate([
      { $match: withDateRange(match, 'detectedAt', from, to) },
      { $group: { _id: null, count: { $sum: 1 }, totalDropLiters: { $sum: '$dropLiters' } } },
    ]),
    MaintenanceRecord.aggregate([
      { $match: withDateRange(match, 'serviceDate', from, to) },
      { $group: { _id: null, count: { $sum: 1 }, totalCost: { $sum: { $ifNull: ['$cost', 0] } } } },
    ]),
    MaintenanceSchedule.countDocuments({ ...match, status: 'active', dueAlertedAt: { $ne: null } }),
    Alert.aggregate([
      { $match: withDateRange(match, 'createdAt', from, to) },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const vehicles = zeroFillByKey(vehicleStatusRows, VEHICLE_STATUS_VALUES);
  vehicles.total = Object.values(vehicles).reduce((sum, n) => sum + n, 0);

  const trip = tripTotals[0] || { count: 0, totalDistanceKm: 0 };
  const refuel = fuelByType.find((r) => r._id === FUEL_EVENT_TYPES.REFUEL) || { count: 0, totalLiters: 0 };
  const drop = fuelByType.find((r) => r._id === FUEL_EVENT_TYPES.DROP) || { count: 0, totalLiters: 0 };
  const theft = theftTotals[0] || { count: 0, totalDropLiters: 0 };
  const maintenance = maintenanceTotals[0] || { count: 0, totalCost: 0 };
  const alerts = zeroFillByKey(alertTotals, ALERT_STATUS_VALUES);
  alerts.total = Object.values(alerts).reduce((sum, n) => sum + n, 0);

  return {
    period: { from, to },
    vehicles,
    trips: { count: trip.count, totalDistanceKm: Math.round(trip.totalDistanceKm * 100) / 100 },
    fuel: {
      refuelCount: refuel.count,
      refuelLiters: Math.round(refuel.totalLiters * 100) / 100,
      dropCount: drop.count,
      dropLiters: Math.round(drop.totalLiters * 100) / 100,
    },
    theft: { count: theft.count, totalDropLiters: Math.round(theft.totalDropLiters * 100) / 100 },
    maintenance: {
      completedCount: maintenance.count,
      totalCost: Math.round(maintenance.totalCost * 100) / 100,
      dueCount: dueScheduleCount,
    },
    alerts,
    // A flat, single-row shape — a fleet summary has nothing to break down
    // per vehicle (that's what the other five reports are for), so CSV
    // export here is just this one row.
    csvRows: [
      {
        vehiclesTotal: vehicles.total,
        tripCount: trip.count,
        totalDistanceKm: Math.round(trip.totalDistanceKm * 100) / 100,
        refuelLiters: Math.round(refuel.totalLiters * 100) / 100,
        dropLiters: Math.round(drop.totalLiters * 100) / 100,
        theftCount: theft.count,
        maintenanceCompletedCount: maintenance.count,
        maintenanceDueCount: dueScheduleCount,
        alertsTotal: alerts.total,
      },
    ],
  };
};

module.exports = {
  getFleetSummaryReport,
  getTripsReport,
  getFuelReport,
  getTheftReport,
  getMaintenanceReport,
  getAlertsReport,
};
