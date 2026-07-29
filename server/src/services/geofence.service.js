const geofenceRepository = require('../repositories/geofence.repository');
const geofenceEventRepository = require('../repositories/geofenceEvent.repository');
const vehicleRepository = require('../repositories/vehicle.repository');
const eventBus = require('../utils/eventBus');
const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');
const { isPointInCircle, isPointInPolygon } = require('../utils/geo');
const { ROLES } = require('../constants/roles');
const { hasPermission } = require('../constants/rolePermissions');
const {
  GEOFENCE_TYPES,
  GEOFENCE_APPLIES_TO,
  GEOFENCE_ALERT_ON,
  GEOFENCE_STATUSES,
  GEOFENCE_EVENT_TYPES,
} = require('../constants/geofence');

const ADMIN_EDITABLE_FIELDS = [
  'name',
  'type',
  'center',
  'radiusKm',
  'polygon',
  'appliesTo',
  'vehicles',
  'alertOn',
];

const checkContainment = (point, geofence) => {
  if (geofence.type === GEOFENCE_TYPES.CIRCLE) {
    return isPointInCircle(point, geofence.center, geofence.radiusKm);
  }
  return isPointInPolygon(point, geofence.polygon);
};

/**
 * Registered on the shared eventBus at module-load time, same pattern as
 * every detection listener since Module 11. Subscribes to
 * 'telemetry:movement' alongside trip.service.js's listener — emitAsync
 * awaits both. Every real crossing is recorded (state-tracking integrity);
 * only crossings matching the geofence's alertOn escalate to an Alert.
 */
const handleMovementReading = async (record) => {
  try {
    const geofences = await geofenceRepository.findActiveForVehicle(record.company, record.vehicle);
    if (geofences.length === 0) return;

    await Promise.all(geofences.map((geofence) => evaluateGeofence(geofence, record)));
  } catch (err) {
    logger.error(`Geofence detection failed for vehicle ${record.vehicle}: ${err.message}`);
  }
};

const evaluateGeofence = async (geofence, record) => {
  const isInside = checkContainment(record.location, geofence);
  const lastEvent = await geofenceEventRepository.findLatest(geofence._id, record.vehicle);
  const wasInside = lastEvent ? lastEvent.eventType === GEOFENCE_EVENT_TYPES.ENTER : false;

  if (isInside === wasInside) return;

  const eventType = isInside ? GEOFENCE_EVENT_TYPES.ENTER : GEOFENCE_EVENT_TYPES.EXIT;
  const geofenceEvent = await geofenceEventRepository.create({
    geofence: geofence._id,
    vehicle: record.vehicle,
    company: record.company,
    eventType,
    location: record.location,
    timestamp: record.timestamp,
  });

  const shouldAlert = geofence.alertOn === GEOFENCE_ALERT_ON.BOTH || geofence.alertOn === eventType;
  if (shouldAlert) {
    // Awaited (not fire-and-forget): this becomes a persisted Alert record
    // via Module 14, the same reliability tier as Module 12's theft:alert.
    await eventBus.emitAsync('geofence:event', {
      ...geofenceEvent.toObject(),
      geofenceName: geofence.name,
    });
  }
};

eventBus.on('telemetry:movement', handleMovementReading);

const resolveCompanyId = (payload, requester) => {
  if (requester.role === ROLES.SUPER_ADMIN) {
    if (!payload.company) {
      throw ApiError.badRequest('company is required when creating a geofence as super_admin');
    }
    return payload.company;
  }
  if (!requester.company) {
    throw ApiError.badRequest('You must create your company before adding geofences');
  }
  return requester.company;
};

const assertVehiclesBelongToCompany = async (vehicleIds, companyId) => {
  if (!vehicleIds || vehicleIds.length === 0) return;
  const vehicles = await Promise.all(vehicleIds.map((id) => vehicleRepository.findById(id)));
  vehicles.forEach((vehicle, index) => {
    if (!vehicle) throw ApiError.notFound(`Vehicle not found: ${vehicleIds[index]}`);
    if (vehicle.company.toString() !== companyId.toString()) {
      throw ApiError.badRequest('All vehicles must belong to the same company as the geofence');
    }
  });
};

const create = async (payload, requester) => {
  const companyId = resolveCompanyId(payload, requester);

  if (payload.appliesTo === GEOFENCE_APPLIES_TO.SPECIFIC_VEHICLES) {
    await assertVehiclesBelongToCompany(payload.vehicles, companyId);
  }

  return geofenceRepository.create({
    company: companyId,
    name: payload.name,
    type: payload.type,
    center: payload.center,
    radiusKm: payload.radiusKm,
    polygon: payload.polygon,
    appliesTo: payload.appliesTo,
    vehicles: payload.appliesTo === GEOFENCE_APPLIES_TO.SPECIFIC_VEHICLES ? payload.vehicles : undefined,
    alertOn: payload.alertOn,
    createdBy: requester.id,
  });
};

const list = (queryString, requester) => {
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  return geofenceRepository.list(queryString, baseFilter);
};

const assertManageable = (geofence, requester) => {
  if (!hasPermission(requester.role, 'geofence:manage')) {
    throw ApiError.forbidden('You do not have permission to manage this geofence');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && geofence.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this geofence');
  }
};

const getById = async (id, requester) => {
  const geofence = await geofenceRepository.findById(id);
  if (!geofence) throw ApiError.notFound('Geofence not found');

  if (!hasPermission(requester.role, 'geofence:read')) {
    throw ApiError.forbidden('You do not have permission to view this geofence');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && geofence.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this geofence');
  }
  return geofence;
};

const update = async (id, payload, requester) => {
  const geofence = await geofenceRepository.findById(id);
  if (!geofence) throw ApiError.notFound('Geofence not found');
  assertManageable(geofence, requester);

  if (payload.appliesTo === GEOFENCE_APPLIES_TO.SPECIFIC_VEHICLES && payload.vehicles) {
    await assertVehiclesBelongToCompany(payload.vehicles, geofence.company);
  }

  const updatePayload = {};
  ADMIN_EDITABLE_FIELDS.forEach((field) => {
    if (payload[field] !== undefined) updatePayload[field] = payload[field];
  });

  if (Object.keys(updatePayload).length === 0) {
    throw ApiError.badRequest('No valid fields to update');
  }

  return geofenceRepository.updateById(id, updatePayload);
};

const deactivate = async (id, requester) => {
  const geofence = await geofenceRepository.findById(id);
  if (!geofence) throw ApiError.notFound('Geofence not found');
  assertManageable(geofence, requester);

  if (geofence.status === GEOFENCE_STATUSES.INACTIVE) {
    throw ApiError.badRequest('Geofence is already inactive');
  }
  return geofenceRepository.updateById(id, { status: GEOFENCE_STATUSES.INACTIVE });
};

const reactivate = async (id, requester) => {
  const geofence = await geofenceRepository.findById(id);
  if (!geofence) throw ApiError.notFound('Geofence not found');
  assertManageable(geofence, requester);

  if (geofence.status === GEOFENCE_STATUSES.ACTIVE) {
    throw ApiError.badRequest('Geofence is already active');
  }
  return geofenceRepository.updateById(id, { status: GEOFENCE_STATUSES.ACTIVE });
};

const listEvents = async (id, queryString, requester) => {
  const geofence = await geofenceRepository.findById(id);
  if (!geofence) throw ApiError.notFound('Geofence not found');

  if (!hasPermission(requester.role, 'geofence:read')) {
    throw ApiError.forbidden('You do not have permission to view this geofence');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && geofence.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this geofence');
  }

  return geofenceEventRepository.list({ ...queryString, geofence: id }, {});
};

module.exports = { create, list, getById, update, deactivate, reactivate, listEvents };
