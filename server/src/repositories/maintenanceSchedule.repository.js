const MaintenanceSchedule = require('../models/maintenanceSchedule.model');
const { paginateQuery } = require('../utils/apiFeatures');
const { MAINTENANCE_SCHEDULE_STATUSES } = require('../constants/maintenance');

// Only used by list()/listDue() - findById/updateById stay unpopulated
// deliberately, since maintenanceRecord.service.js's applyToLinkedSchedule
// compares schedule.vehicle/schedule.company as raw ids.
const VEHICLE_POPULATE = { path: 'vehicle', select: 'registrationNumber make model' };

const create = (data) => MaintenanceSchedule.create(data);

const findById = (id) => MaintenanceSchedule.findById(id);

const updateById = (id, update) => MaintenanceSchedule.findByIdAndUpdate(id, update, { new: true, runValidators: true });

const list = (queryString, baseFilter = {}) =>
  paginateQuery(MaintenanceSchedule, {
    baseFilter,
    queryString,
    searchableFields: [],
    sortDefault: '-createdAt',
    populate: VEHICLE_POPULATE,
  });

/** Active, km-based schedules for a vehicle that haven't already been flagged due this cycle. */
const findActiveKmBasedForVehicle = (vehicleId) =>
  MaintenanceSchedule.find({
    vehicle: vehicleId,
    status: MAINTENANCE_SCHEDULE_STATUSES.ACTIVE,
    nextDueOdometer: { $ne: null },
    dueAlertedAt: null,
  });

/** Active, date-based schedules whose due date has arrived and haven't already been flagged. */
const findDueDateBasedNotYetAlerted = (now) =>
  MaintenanceSchedule.find({
    status: MAINTENANCE_SCHEDULE_STATUSES.ACTIVE,
    nextDueDate: { $ne: null, $lte: now },
    dueAlertedAt: null,
  });

/** Schedules already flagged due by the real detector — see Module 17 README notes. */
const listDue = (baseFilter = {}) =>
  MaintenanceSchedule.find({ ...baseFilter, status: MAINTENANCE_SCHEDULE_STATUSES.ACTIVE, dueAlertedAt: { $ne: null } })
    .sort('-dueAlertedAt')
    .populate(VEHICLE_POPULATE);

module.exports = {
  create,
  findById,
  updateById,
  list,
  findActiveKmBasedForVehicle,
  findDueDateBasedNotYetAlerted,
  listDue,
};
