const mongoose = require('mongoose');
const Vehicle = require('../models/vehicle.model');
const Trip = require('../models/trip.model');
const FuelEvent = require('../models/fuelEvent.model');
const TheftAlert = require('../models/theftAlert.model');
const MaintenanceSchedule = require('../models/maintenanceSchedule.model');
const { assertVehicleAccess } = require('./vehicleAccessGuard');
const { linearRegression, mean } = require('../utils/statistics');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');
const { FUEL_EVENT_TYPES } = require('../constants/fuelMonitoring');
const { TRIP_STATUSES } = require('../constants/tripManagement');
const { THEFT_ALERT_STATUSES } = require('../constants/theftAlert');
const { MAINTENANCE_SCHEDULE_STATUSES } = require('../constants/maintenance');
const {
  PREDICTION_METHODS,
  FUEL_HISTORY_WINDOW_DAYS,
  FUEL_FORECAST_MIN_DATA_POINTS,
  DEFAULT_FUEL_FORECAST_DAYS,
  TRIP_HISTORY_WINDOW_DAYS,
  THEFT_RISK_WINDOW_DAYS,
  THEFT_RISK_SEVERITY_WEIGHTS,
  THEFT_RISK_THRESHOLDS,
} = require('../constants/prediction');

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Same resolveCompanyId pattern as Modules 18/19 — used only by the
 * fleet-wide theft-risk listing; the three per-vehicle predictions instead
 * reuse assertVehicleAccess (Module 10's shared vehicle-scoping guard).
 */
const resolveCompanyId = (query, requester) => {
  if (requester.role === ROLES.SUPER_ADMIN) {
    if (!query.company) throw ApiError.badRequest('company is required when viewing fleet-wide predictions as super_admin');
    return query.company;
  }
  if (!requester.company) throw ApiError.badRequest('You must create your company before viewing predictions');
  return requester.company;
};

/**
 * Linear regression over the last FUEL_HISTORY_WINDOW_DAYS of daily 'drop'
 * volume, extrapolated to the midpoint of the forecast horizon. Below
 * FUEL_FORECAST_MIN_DATA_POINTS distinct days, returns an explicit
 * insufficient-data response rather than dressing up noise as a forecast.
 */
const getFuelForecast = async (vehicleId, query, requester) => {
  const vehicle = await assertVehicleAccess(vehicleId, requester);
  const days = query.days || DEFAULT_FUEL_FORECAST_DAYS;
  const windowStart = new Date(Date.now() - FUEL_HISTORY_WINDOW_DAYS * DAY_MS);

  const dailyRows = await FuelEvent.aggregate([
    { $match: { vehicle: vehicle._id, type: FUEL_EVENT_TYPES.DROP, detectedAt: { $gte: windowStart } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$detectedAt', timezone: 'UTC' } },
        liters: { $sum: { $abs: '$changeLiters' } },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  if (dailyRows.length < FUEL_FORECAST_MIN_DATA_POINTS) {
    return {
      vehicle: vehicle._id,
      method: PREDICTION_METHODS.INSUFFICIENT_DATA,
      historyDays: dailyRows.length,
      message: `At least ${FUEL_FORECAST_MIN_DATA_POINTS} days of fuel-drop history are needed for a forecast; found ${dailyRows.length}.`,
    };
  }

  const dailyLiters = dailyRows.map((row) => row.liters);
  const points = dailyLiters.map((liters, index) => ({ x: index, y: liters }));
  const regression = linearRegression(points);
  const avgDailyLiters = mean(dailyLiters);

  const lastIndex = points.length - 1;
  const midHorizonX = lastIndex + days / 2;
  const projectedDailyLiters = regression ? Math.max(regression.slope * midHorizonX + regression.intercept, 0) : avgDailyLiters;

  return {
    vehicle: vehicle._id,
    method: regression ? PREDICTION_METHODS.LINEAR_REGRESSION : PREDICTION_METHODS.MOVING_AVERAGE,
    historyDays: dailyRows.length,
    horizonDays: days,
    avgDailyLiters: Math.round(avgDailyLiters * 100) / 100,
    trendLitersPerDay: regression ? Math.round(regression.slope * 1000) / 1000 : 0,
    projectedDailyLiters: Math.round(projectedDailyLiters * 100) / 100,
    projectedTotalLiters: Math.round(projectedDailyLiters * days * 100) / 100,
  };
};

/**
 * Combines a vehicle's average daily distance (completed trips over
 * TRIP_HISTORY_WINDOW_DAYS) with each active MaintenanceSchedule's
 * remaining km to project a due date, then takes whichever is sooner
 * against the schedule's own date-based nextDueDate if set. Shows its
 * inputs (avgDailyKm, kmRemaining) so the projection is checkable, not just
 * a number to trust.
 */
const getMaintenanceForecast = async (vehicleId, requester) => {
  const vehicle = await assertVehicleAccess(vehicleId, requester);
  const now = new Date();
  const windowStart = new Date(now.getTime() - TRIP_HISTORY_WINDOW_DAYS * DAY_MS);

  const [schedules, tripTotals] = await Promise.all([
    MaintenanceSchedule.find({ vehicle: vehicle._id, status: MAINTENANCE_SCHEDULE_STATUSES.ACTIVE }),
    Trip.aggregate([
      { $match: { vehicle: vehicle._id, status: TRIP_STATUSES.COMPLETED, startTime: { $gte: windowStart } } },
      { $group: { _id: null, totalDistanceKm: { $sum: { $ifNull: ['$distanceKm', 0] } } } },
    ]),
  ]);

  const avgDailyKm = (tripTotals[0] ? tripTotals[0].totalDistanceKm : 0) / TRIP_HISTORY_WINDOW_DAYS;

  const schedulePredictions = schedules.map((schedule) => {
    let kmRemaining = null;
    let etaDateFromKm = null;

    if (schedule.nextDueOdometer !== null && vehicle.odometerReading !== null && vehicle.odometerReading !== undefined) {
      kmRemaining = Math.max(schedule.nextDueOdometer - vehicle.odometerReading, 0);
      if (avgDailyKm > 0) {
        etaDateFromKm = new Date(now.getTime() + (kmRemaining / avgDailyKm) * DAY_MS);
      }
    }

    const candidateDates = [etaDateFromKm, schedule.nextDueDate].filter(Boolean);
    const projectedDueDate = candidateDates.length ? new Date(Math.min(...candidateDates.map((d) => d.getTime()))) : null;

    return {
      schedule: schedule._id,
      type: schedule.type,
      isOverdue: Boolean(schedule.dueAlertedAt),
      kmRemaining,
      nextDueDate: schedule.nextDueDate,
      projectedDueDate,
      method: projectedDueDate ? PREDICTION_METHODS.MOVING_AVERAGE : PREDICTION_METHODS.INSUFFICIENT_DATA,
    };
  });

  return {
    vehicle: vehicle._id,
    avgDailyKm: Math.round(avgDailyKm * 100) / 100,
    schedules: schedulePredictions,
  };
};

const computeRiskScore = (bySeverity) =>
  Object.entries(THEFT_RISK_SEVERITY_WEIGHTS).reduce((score, [severity, weight]) => score + (bySeverity[severity] || 0) * weight, 0);

const bucketRiskLevel = (score) => {
  if (score >= THEFT_RISK_THRESHOLDS.HIGH) return 'high';
  if (score >= THEFT_RISK_THRESHOLDS.MEDIUM) return 'medium';
  return 'low';
};

/**
 * A severity-weighted count of TheftAlerts over a trailing window — a
 * transparent scoring rule (weights + cutoffs are named constants, not
 * tuned coefficients hidden in code), not a trained classifier.
 */
const getTheftRiskForVehicle = async (vehicleId, requester) => {
  const vehicle = await assertVehicleAccess(vehicleId, requester);
  const windowStart = new Date(Date.now() - THEFT_RISK_WINDOW_DAYS * DAY_MS);
  const baseMatch = { vehicle: vehicle._id, detectedAt: { $gte: windowStart } };

  const [severityRows, openCount, dropLitersRow] = await Promise.all([
    TheftAlert.aggregate([{ $match: baseMatch }, { $group: { _id: '$severity', count: { $sum: 1 } } }]),
    TheftAlert.countDocuments({ ...baseMatch, status: THEFT_ALERT_STATUSES.OPEN }),
    TheftAlert.aggregate([{ $match: baseMatch }, { $group: { _id: null, totalDropLiters: { $sum: '$dropLiters' } } }]),
  ]);

  const bySeverity = { low: 0, medium: 0, high: 0 };
  severityRows.forEach((row) => {
    bySeverity[row._id] = row.count;
  });
  const totalAlerts = Object.values(bySeverity).reduce((sum, n) => sum + n, 0);
  const riskScore = computeRiskScore(bySeverity);

  return {
    vehicle: vehicle._id,
    method: PREDICTION_METHODS.WEIGHTED_SCORE,
    windowDays: THEFT_RISK_WINDOW_DAYS,
    totalAlerts,
    bySeverity,
    openCount,
    totalDropLiters: Math.round(((dropLitersRow[0] && dropLitersRow[0].totalDropLiters) || 0) * 100) / 100,
    riskScore,
    riskLevel: bucketRiskLevel(riskScore),
  };
};

const getTheftRiskFleet = async (query, requester) => {
  const companyId = resolveCompanyId(query, requester);
  const match = { company: new mongoose.Types.ObjectId(companyId) };
  const windowStart = new Date(Date.now() - THEFT_RISK_WINDOW_DAYS * DAY_MS);

  const rows = await TheftAlert.aggregate([
    { $match: { ...match, detectedAt: { $gte: windowStart } } },
    { $group: { _id: { vehicle: '$vehicle', severity: '$severity' }, count: { $sum: 1 } } },
  ]);

  const bySeverityByVehicle = new Map();
  rows.forEach((row) => {
    const key = row._id.vehicle.toString();
    if (!bySeverityByVehicle.has(key)) bySeverityByVehicle.set(key, { low: 0, medium: 0, high: 0 });
    bySeverityByVehicle.get(key)[row._id.severity] = row.count;
  });

  const vehicleIds = [...bySeverityByVehicle.keys()];
  const vehicles = await Vehicle.find({ _id: { $in: vehicleIds } }).select('registrationNumber');
  const registrationByVehicle = new Map(vehicles.map((v) => [v._id.toString(), v.registrationNumber]));

  const results = vehicleIds.map((id) => {
    const bySeverity = bySeverityByVehicle.get(id);
    const riskScore = computeRiskScore(bySeverity);
    return {
      vehicle: id,
      registrationNumber: registrationByVehicle.get(id) || null,
      bySeverity,
      totalAlerts: Object.values(bySeverity).reduce((sum, n) => sum + n, 0),
      riskScore,
      riskLevel: bucketRiskLevel(riskScore),
    };
  });

  results.sort((a, b) => b.riskScore - a.riskScore);

  return { method: PREDICTION_METHODS.WEIGHTED_SCORE, windowDays: THEFT_RISK_WINDOW_DAYS, vehicles: results };
};

module.exports = { getFuelForecast, getMaintenanceForecast, getTheftRiskForVehicle, getTheftRiskFleet };
