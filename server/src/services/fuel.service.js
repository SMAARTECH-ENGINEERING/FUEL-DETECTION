const telemetryRepository = require('../repositories/telemetry.repository');
const fuelEventRepository = require('../repositories/fuelEvent.repository');
const ApiError = require('../utils/ApiError');
const { assertVehicleAccess } = require('./vehicleAccessGuard');
const { FUEL_EVENT_TYPES } = require('../constants/fuelMonitoring');

const HAS_FUEL_FILTER = { fuelLevel: { $ne: null } };

const toLiters = (percent, tankCapacity) => (percent / 100) * tankCapacity;

const shapeReading = (doc, tankCapacity) => ({
  vehicle: doc.vehicle,
  fuelLevelPercent: doc.fuelLevel,
  fuelLevelLiters: toLiters(doc.fuelLevel, tankCapacity),
  timestamp: doc.timestamp,
});

const getCurrentLevel = async (vehicleId, requester) => {
  const vehicle = await assertVehicleAccess(vehicleId, requester);

  const reading = await telemetryRepository.findLatestForVehicle(vehicleId, HAS_FUEL_FILTER);
  if (!reading) throw ApiError.notFound('No fuel level reading found for this vehicle');

  return shapeReading(reading, vehicle.fuelTankCapacity);
};

const getHistory = async (vehicleId, queryString, requester) => {
  const vehicle = await assertVehicleAccess(vehicleId, requester);

  const { data, meta } = await telemetryRepository.list({ ...queryString, vehicle: vehicleId }, HAS_FUEL_FILTER);

  return { data: data.map((doc) => shapeReading(doc, vehicle.fuelTankCapacity)), meta };
};

/**
 * consumed% = totalRefueled% (sum of refuel FuelEvents in range) − netLevelChange%.
 * e.g. start 80%, one +30% refuel, end 60% -> consumed = 30 - (60-80) = 50%.
 * Not fine-grained integration of every small decrease — a simplification
 * that uses data already on hand (Telemetry's range endpoints + persisted
 * FuelEvents) rather than recomputing from every raw reading.
 */
const getConsumption = async (vehicleId, queryString, requester) => {
  const vehicle = await assertVehicleAccess(vehicleId, requester);
  const range = queryString.timestamp || {};

  const [first, last, totalRefueledPercent] = await Promise.all([
    telemetryRepository.findFirstFuelReadingInRange(vehicleId, range),
    telemetryRepository.findLastFuelReadingInRange(vehicleId, range),
    fuelEventRepository.sumChangePercentByType(vehicleId, FUEL_EVENT_TYPES.REFUEL, range),
  ]);

  if (!first || !last) {
    throw ApiError.notFound('No fuel level readings found for this vehicle in the given range');
  }

  const netChangePercent = last.fuelLevel - first.fuelLevel;
  const consumedPercent = Math.max(totalRefueledPercent - netChangePercent, 0);
  const consumedLiters = toLiters(consumedPercent, vehicle.fuelTankCapacity);

  let distanceKm = null;
  let litersPer100Km = null;
  if (first.odometer !== undefined && last.odometer !== undefined && first.odometer !== null && last.odometer !== null) {
    distanceKm = last.odometer - first.odometer;
    if (distanceKm > 0) {
      litersPer100Km = (consumedLiters / distanceKm) * 100;
    }
  }

  return {
    vehicle: vehicleId,
    periodStart: first.timestamp,
    periodEnd: last.timestamp,
    startLevelPercent: first.fuelLevel,
    endLevelPercent: last.fuelLevel,
    totalRefueledPercent,
    consumedPercent,
    consumedLiters,
    distanceKm,
    litersPer100Km,
  };
};

module.exports = { getCurrentLevel, getHistory, getConsumption };
