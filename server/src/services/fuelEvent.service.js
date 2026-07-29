const telemetryRepository = require('../repositories/telemetry.repository');
const vehicleRepository = require('../repositories/vehicle.repository');
const fuelEventRepository = require('../repositories/fuelEvent.repository');
const eventBus = require('../utils/eventBus');
const logger = require('../config/logger');
const { assertVehicleAccess } = require('./vehicleAccessGuard');
const settingsService = require('./settings.service');
const { FUEL_EVENT_TYPES } = require('../constants/fuelMonitoring');

/**
 * Compares a new fuel-bearing reading against the immediately preceding one
 * for the same vehicle; persists a FuelEvent if the change crosses the
 * threshold. Registered on the shared eventBus at module-load time (this
 * file is required, directly or transitively, as soon as the app boots via
 * routes/index.js) — no separate init() call to remember to invoke.
 */
const handleFuelReading = async (record) => {
  try {
    const previous = await telemetryRepository.findPreviousFuelReading(record.vehicle, record.timestamp);
    if (!previous) return; // first-ever fuel reading for this vehicle — nothing to compare

    const changePercent = record.fuelLevel - previous.fuelLevel;
    // Module 21: per-company configurable (falls back to the Module 11
    // default if the company never customized it) instead of a fixed constant.
    const { fuelEventThresholdPercent } = await settingsService.getEffectiveSettings(record.company);
    if (Math.abs(changePercent) < fuelEventThresholdPercent) return;

    const vehicle = await vehicleRepository.findById(record.vehicle);
    if (!vehicle) return;

    const changeLiters = (changePercent / 100) * vehicle.fuelTankCapacity;

    const fuelEvent = await fuelEventRepository.create({
      vehicle: record.vehicle,
      company: record.company,
      type: changePercent > 0 ? FUEL_EVENT_TYPES.REFUEL : FUEL_EVENT_TYPES.DROP,
      previousLevel: previous.fuelLevel,
      currentLevel: record.fuelLevel,
      changePercent,
      changeLiters,
      previousTimestamp: previous.timestamp,
      currentTimestamp: record.timestamp,
    });

    // Awaited (not fire-and-forget): Module 12 turns this into a persisted
    // TheftAlert, another security-relevant record, so it gets the same
    // "durably processed before the device's ingest request completes"
    // guarantee as fuel-event detection itself — while this module still
    // never imports or knows Module 12 exists. Any error a listener throws
    // is caught by this function's own try/catch below, so a bug in a much
    // later module can never break fuel-event detection.
    await eventBus.emitAsync('fuel:event', fuelEvent);
  } catch (err) {
    logger.error(`Fuel event detection failed for vehicle ${record.vehicle}: ${err.message}`);
  }
};

eventBus.on('telemetry:fuel', handleFuelReading);

const listEvents = async (vehicleId, queryString, requester) => {
  await assertVehicleAccess(vehicleId, requester);
  return fuelEventRepository.list({ ...queryString, vehicle: vehicleId }, {});
};

module.exports = { listEvents };
