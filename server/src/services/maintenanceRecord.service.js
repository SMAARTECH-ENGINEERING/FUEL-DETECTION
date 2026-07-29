const maintenanceRecordRepository = require('../repositories/maintenanceRecord.repository');
const maintenanceScheduleRepository = require('../repositories/maintenanceSchedule.repository');
const vehicleRepository = require('../repositories/vehicle.repository');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');
const { hasPermission } = require('../constants/rolePermissions');
const { computeNextDue } = require('./maintenanceSchedule.service');

const resolveCompanyId = (payload, requester) => {
  if (requester.role === ROLES.SUPER_ADMIN) {
    if (!payload.company) {
      throw ApiError.badRequest('company is required when logging a maintenance record as super_admin');
    }
    return payload.company;
  }
  if (!requester.company) {
    throw ApiError.badRequest('You must create your company before logging maintenance records');
  }
  return requester.company;
};

/**
 * Logging a completed service is the one action that closes out the current
 * due-cycle: it recomputes the linked schedule's baseline and next-due
 * markers, and clears dueAlertedAt so the next cycle can alert again once it
 * comes due — without this, a schedule that was ever flagged due would never
 * alert again.
 */
const applyToLinkedSchedule = async (schedule, record) => {
  if (schedule.company.toString() !== record.company.toString()) {
    throw ApiError.badRequest('Schedule must belong to the same company as the maintenance record');
  }
  if (schedule.vehicle.toString() !== record.vehicle.toString()) {
    throw ApiError.badRequest('Schedule must belong to the same vehicle as the maintenance record');
  }

  const { nextDueOdometer, nextDueDate } = computeNextDue({
    intervalKm: schedule.intervalKm,
    intervalDays: schedule.intervalDays,
    lastServiceOdometer: record.odometerAtService,
    lastServiceDate: record.serviceDate,
  });

  await maintenanceScheduleRepository.updateById(schedule._id, {
    lastServiceOdometer: record.odometerAtService,
    lastServiceDate: record.serviceDate,
    nextDueOdometer,
    nextDueDate,
    dueAlertedAt: null,
  });
};

const create = async (payload, requester) => {
  const companyId = resolveCompanyId(payload, requester);

  const vehicle = await vehicleRepository.findById(payload.vehicle);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  if (vehicle.company.toString() !== companyId.toString()) {
    throw ApiError.badRequest('Vehicle must belong to the same company as the maintenance record');
  }

  let schedule = null;
  if (payload.schedule) {
    schedule = await maintenanceScheduleRepository.findById(payload.schedule);
    if (!schedule) throw ApiError.notFound('Maintenance schedule not found');
  }

  const record = await maintenanceRecordRepository.create({
    company: companyId,
    vehicle: payload.vehicle,
    schedule: payload.schedule || null,
    type: payload.type,
    serviceDate: payload.serviceDate,
    odometerAtService: payload.odometerAtService,
    cost: payload.cost,
    vendor: payload.vendor,
    notes: payload.notes,
    performedBy: requester.id,
  });

  if (schedule) {
    await applyToLinkedSchedule(schedule, record);
  }

  return record;
};

const list = (queryString, requester) => {
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  return maintenanceRecordRepository.list(queryString, baseFilter);
};

const getById = async (id, requester) => {
  const record = await maintenanceRecordRepository.findById(id);
  if (!record) throw ApiError.notFound('Maintenance record not found');

  if (!hasPermission(requester.role, 'maintenance:read')) {
    throw ApiError.forbidden('You do not have permission to view this maintenance record');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && record.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this maintenance record');
  }
  return record;
};

module.exports = { create, list, getById };
