const Vehicle = require('../models/vehicle.model');
const { paginateQuery } = require('../utils/apiFeatures');

// Only used by list() - findById/updateById stay unpopulated deliberately,
// since assign/unassignDriver's callers (and their tests) compare
// `vehicle.assignedDriver` against a raw driver id string.
const ASSIGNED_DRIVER_POPULATE = {
  path: 'assignedDriver',
  populate: { path: 'user', select: 'name email phone' },
};

const create = (data) => Vehicle.create(data);

const findById = (id) => Vehicle.findById(id);

const updateById = (id, update) => Vehicle.findByIdAndUpdate(id, update, { new: true, runValidators: true });

const list = (queryString, baseFilter = {}) =>
  paginateQuery(Vehicle, {
    baseFilter,
    queryString,
    searchableFields: ['registrationNumber', 'make', 'model', 'vin'],
    sortDefault: '-createdAt',
    populate: ASSIGNED_DRIVER_POPULATE,
  });

module.exports = { create, findById, updateById, list };
