const telemetryRepository = require('../repositories/telemetry.repository');
const vehicleRepository = require('../repositories/vehicle.repository');
const driverRepository = require('../repositories/driver.repository');
const tripRepository = require('../repositories/trip.repository');
const eventBus = require('../utils/eventBus');
const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');
const { sumPathDistanceKm } = require('../utils/geo');
const { assertVehicleAccess } = require('./vehicleAccessGuard');
const { ROLES } = require('../constants/roles');
const { hasPermission } = require('../constants/rolePermissions');
const { MOVING_SPEED_THRESHOLD_KMH, TRIP_END_INACTIVITY_MINUTES } = require('../constants/tripManagement');

const computeDistanceKm = async (trip, endOdometer) => {
  if (trip.startOdometer !== null && trip.startOdometer !== undefined && endOdometer !== null && endOdometer !== undefined) {
    return endOdometer - trip.startOdometer;
  }
  const points = await telemetryRepository.findLocationsInWindow(trip.vehicle, trip.startTime, trip.lastMovementAt);
  return sumPathDistanceKm(points.map((p) => p.location));
};

const finalizeTrip = async (trip) => {
  const endTime = trip.lastMovementAt;
  const endLocation = trip.lastMovementLocation;
  const endOdometer = trip.lastMovementOdometer;

  const durationSeconds = Math.max(Math.round((endTime.getTime() - trip.startTime.getTime()) / 1000), 0);
  const distanceKm = await computeDistanceKm(trip, endOdometer);
  const movement = await telemetryRepository.getMovementSummary(trip.vehicle, trip.startTime, endTime);

  const durationHours = durationSeconds / 3600;
  const avgSpeed = durationHours > 0 && distanceKm !== null ? distanceKm / durationHours : null;

  const completed = await tripRepository.updateById(trip._id, {
    status: 'completed',
    endTime,
    endLocation,
    endOdometer,
    distanceKm,
    maxSpeed: movement.maxSpeed,
    avgSpeed,
    durationSeconds,
  });

  eventBus.emit('trip:completed', completed);
  return completed;
};

/**
 * Registered on the shared eventBus at module-load time, same pattern as
 * fuelEvent.service.js / theftAlert.service.js. Subscribes to
 * 'telemetry:movement' — a trip record is persisted business data queried
 * later as history, not a cosmetic live feed like GPS's push, so it needs
 * its own awaited (emitAsync) event rather than sharing 'telemetry:location'.
 */
const handleLocationReading = async (record) => {
  try {
    if (record.speed === undefined || record.speed === null) return;

    const isMoving = record.speed > MOVING_SPEED_THRESHOLD_KMH;
    const existingTrip = await tripRepository.findInProgress(record.vehicle);

    if (!existingTrip) {
      if (!isMoving) return;

      const vehicle = await vehicleRepository.findById(record.vehicle);
      const started = await tripRepository.create({
        vehicle: record.vehicle,
        company: record.company,
        driver: vehicle?.assignedDriver || null,
        status: 'in_progress',
        startTime: record.timestamp,
        startLocation: record.location,
        startOdometer: record.odometer ?? null,
        lastMovementAt: record.timestamp,
        lastMovementLocation: record.location,
        lastMovementOdometer: record.odometer ?? null,
      });
      eventBus.emit('trip:started', started);
      return;
    }

    if (isMoving) {
      await tripRepository.updateById(existingTrip._id, {
        lastMovementAt: record.timestamp,
        lastMovementLocation: record.location,
        lastMovementOdometer: record.odometer ?? existingTrip.lastMovementOdometer,
      });
      return;
    }

    const inactiveMinutes = (record.timestamp.getTime() - existingTrip.lastMovementAt.getTime()) / 60000;
    if (inactiveMinutes >= TRIP_END_INACTIVITY_MINUTES) {
      await finalizeTrip(existingTrip);
    }
  } catch (err) {
    logger.error(`Trip detection failed for vehicle ${record.vehicle}: ${err.message}`);
  }
};

eventBus.on('telemetry:movement', handleLocationReading);

/**
 * Force-closes a trip that's been inactive well past the normal end
 * timeout, for devices that stop reporting entirely after parking. Called
 * only by the stale-trip cron job (jobs/staleTripCleanup.job.js).
 */
const forceCompleteStaleTrip = (trip) => finalizeTrip(trip);

const list = async (queryString, requester) => {
  if (requester.role === ROLES.DRIVER) {
    const driverProfile = await driverRepository.findByUserId(requester.id);
    if (!driverProfile) {
      return { data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 1 } };
    }
    return tripRepository.list(queryString, { company: requester.company, driver: driverProfile._id });
  }

  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  return tripRepository.list(queryString, baseFilter);
};

const getById = async (id, requester) => {
  const trip = await tripRepository.findById(id);
  if (!trip) throw ApiError.notFound('Trip not found');

  if (requester.role === ROLES.DRIVER) {
    const driverProfile = await driverRepository.findByUserId(requester.id);
    if (!driverProfile || !trip.driver || trip.driver.toString() !== driverProfile._id.toString()) {
      throw ApiError.forbidden('You do not have access to this trip');
    }
    return trip;
  }

  if (!hasPermission(requester.role, 'trip:read')) {
    throw ApiError.forbidden('You do not have permission to view this trip');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && trip.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this trip');
  }
  return trip;
};

const getCurrentTrip = async (vehicleId, requester) => {
  await assertVehicleAccess(vehicleId, requester);

  const trip = await tripRepository.findInProgress(vehicleId);
  if (!trip) throw ApiError.notFound('This vehicle is not currently on a trip');
  return trip;
};

module.exports = { list, getById, getCurrentTrip, forceCompleteStaleTrip };
