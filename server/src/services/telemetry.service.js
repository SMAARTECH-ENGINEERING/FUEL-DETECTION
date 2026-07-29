const telemetryRepository = require('../repositories/telemetry.repository');
const ApiError = require('../utils/ApiError');
const eventBus = require('../utils/eventBus');
const { ROLES } = require('../constants/roles');

const buildRecord = (reading, device) => ({
  device: device._id,
  vehicle: device.vehicle,
  company: device.company,
  timestamp: reading.timestamp,
  receivedAt: new Date(),
  location: reading.location || null,
  speed: reading.speed,
  heading: reading.heading,
  altitude: reading.altitude,
  fuelLevel: reading.fuelLevel,
  odometer: reading.odometer,
  engineStatus: reading.engineStatus,
  batteryLevel: reading.batteryLevel,
  rawPayload: reading.rawPayload || null,
});

/**
 * device.company/device.vehicle (from the authenticated device, never the
 * request body) are the only source of truth for who a reading belongs to.
 */
const ingest = async (body, device) => {
  const readings = Array.isArray(body) ? body : [body];
  const records = readings.map((reading) => buildRecord(reading, device));

  if (records.length === 1) {
    await telemetryRepository.create(records[0]);
  } else {
    await telemetryRepository.insertMany(records);
  }

  // GPS push is fire-and-forget (a missed live-map update self-heals on the
  // next reading) — 'telemetry:location'. Fuel-event detection, trip
  // detection, and geofence detection are all awaited via emitAsync — all
  // three produce persisted business records, so losing any of them to a
  // race or a process crash mid-emit would be a real problem, unlike a
  // cosmetic live-map dot.
  //
  // 'telemetry:movement' fires on any location-bearing reading — it used to
  // also require `speed`, a coupling that made sense when only trip
  // detection listened (it genuinely needs speed) but had no reason to gate
  // Module 16's geofence detection (which only needs location). Trip
  // detection's own internal guard (`if (!speed) return`) already protects
  // it from acting on speed-less readings, so widening this trigger changed
  // nothing about trip behavior while unblocking geofence detection for
  // location-only devices. Multiple listeners on the same event name is by
  // design — emitAsync awaits every one of them.
  //
  // Records are processed one at a time, in order, rather than via
  // `Promise.all` over a `.map` — a batch upload (a device catching up after
  // being offline) can contain many readings for the same vehicle, and both
  // trip detection and geofence detection read the current in-progress
  // trip/geofence state before deciding what to do with each reading. Firing
  // all of a batch's readings concurrently raced that read against sibling
  // readings' writes, so trip detection saw "no trip yet" for every reading
  // in the batch and fragmented one real trip into as many trips as there
  // were readings. Processing in order makes each reading see the previous
  // reading's committed state, exactly as if the device had sent them one at
  // a time.
  for (const record of records) {
    if (record.location) eventBus.emit('telemetry:location', record);
    if (record.fuelLevel !== undefined && record.fuelLevel !== null) {
      await eventBus.emitAsync('telemetry:fuel', record);
    }
    if (record.location) {
      await eventBus.emitAsync('telemetry:movement', record);
    }
    // Odometer-based maintenance due-detection (Module 17) needs neither
    // location nor speed — a dedicated event, same shape as 'telemetry:fuel',
    // rather than piggybacking on 'telemetry:movement' for an unrelated concern.
    if (record.odometer !== undefined && record.odometer !== null) {
      await eventBus.emitAsync('telemetry:odometer', record);
    }
  }

  return { count: records.length };
};

const list = (queryString, requester) => {
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  return telemetryRepository.list(queryString, baseFilter);
};

const latest = async (vehicleId, requester) => {
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };

  if (vehicleId) {
    const reading = await telemetryRepository.findLatestForVehicle(vehicleId, baseFilter);
    if (!reading) throw ApiError.notFound('No telemetry found for this vehicle');
    return reading;
  }

  return telemetryRepository.findLatestPerVehicle(baseFilter);
};

module.exports = { ingest, list, latest };
