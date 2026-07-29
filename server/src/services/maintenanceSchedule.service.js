const maintenanceScheduleRepository = require('../repositories/maintenanceSchedule.repository');
const vehicleRepository = require('../repositories/vehicle.repository');
const eventBus = require('../utils/eventBus');
const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');
const { hasPermission } = require('../constants/rolePermissions');
const { MAINTENANCE_SCHEDULE_STATUSES } = require('../constants/maintenance');

const ADMIN_EDITABLE_FIELDS = ['type', 'intervalKm', 'intervalDays', 'notes'];

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Derives the next-due markers from whatever baseline exists. Called both at
 * creation (if an initial baseline is supplied — a vehicle that already had
 * service history before this system existed) and whenever a MaintenanceRecord
 * is logged against the schedule (maintenanceRecord.service.js).
 */
const computeNextDue = ({ intervalKm, intervalDays, lastServiceOdometer, lastServiceDate }) => ({
  nextDueOdometer:
    intervalKm && lastServiceOdometer !== null && lastServiceOdometer !== undefined
      ? lastServiceOdometer + intervalKm
      : null,
  nextDueDate:
    intervalDays && lastServiceDate ? new Date(new Date(lastServiceDate).getTime() + intervalDays * DAY_MS) : null,
});

/**
 * Registered on the shared eventBus at module-load time, same pattern as
 * every detection listener since Module 11. Reacts to 'telemetry:odometer'
 * (Module 17's dedicated event — see telemetry.service.js) rather than
 * 'telemetry:movement', since this check needs neither location nor speed.
 */
const handleOdometerReading = async (record) => {
  try {
    const schedules = await maintenanceScheduleRepository.findActiveKmBasedForVehicle(record.vehicle);
    await Promise.all(schedules.map((schedule) => evaluateKmSchedule(schedule, record)));
  } catch (err) {
    logger.error(`Maintenance km-detection failed for vehicle ${record.vehicle}: ${err.message}`);
  }
};

const evaluateKmSchedule = async (schedule, record) => {
  if (record.odometer < schedule.nextDueOdometer) return;

  const updated = await maintenanceScheduleRepository.updateById(schedule._id, { dueAlertedAt: new Date() });
  // Awaited (not fire-and-forget): becomes a persisted Alert via Module 14,
  // same reliability tier as Module 12's theft:alert and Module 16's
  // geofence:event.
  await eventBus.emitAsync('maintenance:due', updated.toObject());
};

eventBus.on('telemetry:odometer', handleOdometerReading);

const resolveCompanyId = (payload, requester) => {
  if (requester.role === ROLES.SUPER_ADMIN) {
    if (!payload.company) {
      throw ApiError.badRequest('company is required when creating a maintenance schedule as super_admin');
    }
    return payload.company;
  }
  if (!requester.company) {
    throw ApiError.badRequest('You must create your company before adding maintenance schedules');
  }
  return requester.company;
};

const assertVehicleBelongsToCompany = async (vehicleId, companyId) => {
  const vehicle = await vehicleRepository.findById(vehicleId);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  if (vehicle.company.toString() !== companyId.toString()) {
    throw ApiError.badRequest('Vehicle must belong to the same company as the maintenance schedule');
  }
};

const create = async (payload, requester) => {
  const companyId = resolveCompanyId(payload, requester);
  await assertVehicleBelongsToCompany(payload.vehicle, companyId);

  const lastServiceOdometer = payload.lastServiceOdometer ?? null;
  const lastServiceDate = payload.lastServiceDate ?? null;
  const { nextDueOdometer, nextDueDate } = computeNextDue({
    intervalKm: payload.intervalKm,
    intervalDays: payload.intervalDays,
    lastServiceOdometer,
    lastServiceDate,
  });

  return maintenanceScheduleRepository.create({
    company: companyId,
    vehicle: payload.vehicle,
    type: payload.type,
    intervalKm: payload.intervalKm ?? null,
    intervalDays: payload.intervalDays ?? null,
    lastServiceOdometer,
    lastServiceDate,
    nextDueOdometer,
    nextDueDate,
    notes: payload.notes,
    createdBy: requester.id,
  });
};

const list = (queryString, requester) => {
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  return maintenanceScheduleRepository.list(queryString, baseFilter);
};

/**
 * Reflects schedules the real detector (handleOdometerReading above, or the
 * daily cron job) has already flagged via dueAlertedAt — it does not
 * recompute due-state independently. A second, parallel due-computation here
 * would risk disagreeing with the mechanism that actually raises the Alert.
 */
const listDue = (requester) => {
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  return maintenanceScheduleRepository.listDue(baseFilter);
};

const assertManageable = (schedule, requester) => {
  if (!hasPermission(requester.role, 'maintenance:manage')) {
    throw ApiError.forbidden('You do not have permission to manage this maintenance schedule');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && schedule.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this maintenance schedule');
  }
};

const getById = async (id, requester) => {
  const schedule = await maintenanceScheduleRepository.findById(id);
  if (!schedule) throw ApiError.notFound('Maintenance schedule not found');

  if (!hasPermission(requester.role, 'maintenance:read')) {
    throw ApiError.forbidden('You do not have permission to view this maintenance schedule');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && schedule.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this maintenance schedule');
  }
  return schedule;
};

const update = async (id, payload, requester) => {
  const schedule = await maintenanceScheduleRepository.findById(id);
  if (!schedule) throw ApiError.notFound('Maintenance schedule not found');
  assertManageable(schedule, requester);

  const updatePayload = {};
  ADMIN_EDITABLE_FIELDS.forEach((field) => {
    if (payload[field] !== undefined) updatePayload[field] = payload[field];
  });

  if (Object.keys(updatePayload).length === 0) {
    throw ApiError.badRequest('No valid fields to update');
  }

  // Interval changed — recompute next-due markers from the existing baseline
  // so the schedule doesn't keep alerting against a stale threshold.
  if (updatePayload.intervalKm !== undefined || updatePayload.intervalDays !== undefined) {
    const { nextDueOdometer, nextDueDate } = computeNextDue({
      intervalKm: updatePayload.intervalKm ?? schedule.intervalKm,
      intervalDays: updatePayload.intervalDays ?? schedule.intervalDays,
      lastServiceOdometer: schedule.lastServiceOdometer,
      lastServiceDate: schedule.lastServiceDate,
    });
    updatePayload.nextDueOdometer = nextDueOdometer;
    updatePayload.nextDueDate = nextDueDate;
  }

  return maintenanceScheduleRepository.updateById(id, updatePayload);
};

const deactivate = async (id, requester) => {
  const schedule = await maintenanceScheduleRepository.findById(id);
  if (!schedule) throw ApiError.notFound('Maintenance schedule not found');
  assertManageable(schedule, requester);

  if (schedule.status === MAINTENANCE_SCHEDULE_STATUSES.INACTIVE) {
    throw ApiError.badRequest('Maintenance schedule is already inactive');
  }
  return maintenanceScheduleRepository.updateById(id, { status: MAINTENANCE_SCHEDULE_STATUSES.INACTIVE });
};

const reactivate = async (id, requester) => {
  const schedule = await maintenanceScheduleRepository.findById(id);
  if (!schedule) throw ApiError.notFound('Maintenance schedule not found');
  assertManageable(schedule, requester);

  if (schedule.status === MAINTENANCE_SCHEDULE_STATUSES.ACTIVE) {
    throw ApiError.badRequest('Maintenance schedule is already active');
  }
  return maintenanceScheduleRepository.updateById(id, { status: MAINTENANCE_SCHEDULE_STATUSES.ACTIVE });
};

module.exports = { computeNextDue, create, list, listDue, getById, update, deactivate, reactivate };
