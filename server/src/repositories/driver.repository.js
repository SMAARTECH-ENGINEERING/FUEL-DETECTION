const Driver = require('../models/driver.model');
const { paginateQuery } = require('../utils/apiFeatures');

const USER_POPULATE = { path: 'user', select: 'name email phone isActive' };
const LIST_POPULATE = [USER_POPULATE, { path: 'assignedVehicle', select: 'registrationNumber make model' }];

const create = (data) => Driver.create(data);

const findById = (id) => Driver.findById(id).populate(USER_POPULATE);

const existsByUser = (userId) => Driver.exists({ user: userId });

const findByUserId = (userId) => Driver.findOne({ user: userId });

const updateById = (id, update) =>
  Driver.findByIdAndUpdate(id, update, { new: true, runValidators: true }).populate(USER_POPULATE);

const list = (queryString, baseFilter = {}) =>
  paginateQuery(Driver, {
    baseFilter,
    queryString,
    searchableFields: ['licenseNumber'],
    sortDefault: '-createdAt',
    populate: LIST_POPULATE,
  });

module.exports = { create, findById, existsByUser, findByUserId, updateById, list };
