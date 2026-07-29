const MaintenanceRecord = require('../models/maintenanceRecord.model');
const { paginateQuery } = require('../utils/apiFeatures');

// Only used by list() - findById stays unpopulated, same reasoning as
// maintenanceSchedule.repository's VEHICLE_POPULATE.
const VEHICLE_POPULATE = { path: 'vehicle', select: 'registrationNumber make model' };

const create = (data) => MaintenanceRecord.create(data);

const findById = (id) => MaintenanceRecord.findById(id);

const list = (queryString, baseFilter = {}) =>
  paginateQuery(MaintenanceRecord, {
    baseFilter,
    queryString,
    searchableFields: ['vendor', 'notes'],
    sortDefault: '-serviceDate',
    populate: VEHICLE_POPULATE,
  });

module.exports = { create, findById, list };
