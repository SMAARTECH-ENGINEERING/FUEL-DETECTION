const Device = require('../models/device.model');
const { paginateQuery } = require('../utils/apiFeatures');

// Only used by list() - findById/updateById stay unpopulated, since install/
// uninstall's callers (and their tests) compare `device.vehicle` against a
// raw vehicle id string, same convention as vehicle.repository.js's assignedDriver.
const VEHICLE_POPULATE = { path: 'vehicle', select: 'registrationNumber make model' };

const create = (data) => Device.create(data);

const findById = (id) => Device.findById(id);

const updateById = (id, update) => Device.findByIdAndUpdate(id, update, { new: true, runValidators: true });

const findByApiKeyHash = (hash) => Device.findOne({ apiKeyHash: hash }).select('+apiKeyHash');

const list = (queryString, baseFilter = {}) =>
  paginateQuery(Device, {
    baseFilter,
    queryString,
    searchableFields: ['serialNumber', 'imei', 'manufacturer', 'model'],
    sortDefault: '-createdAt',
    populate: VEHICLE_POPULATE,
  });

module.exports = { create, findById, updateById, findByApiKeyHash, list };
