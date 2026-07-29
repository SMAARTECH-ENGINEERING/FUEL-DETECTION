const Trip = require('../models/trip.model');
const { paginateQuery } = require('../utils/apiFeatures');
const { TRIP_STATUSES } = require('../constants/tripManagement');

// Only used by list() - findById/findInProgress/updateById stay unpopulated
// deliberately, same reasoning as vehicle.repository's ASSIGNED_DRIVER_POPULATE:
// the trip-detection path (trip.service.js) reads/writes these as raw ids.
const LIST_POPULATE = [
  { path: 'vehicle', select: 'registrationNumber make model' },
  { path: 'driver', populate: { path: 'user', select: 'name' } },
];

const create = (data) => Trip.create(data);

const findById = (id) => Trip.findById(id);

const findInProgress = (vehicleId) => Trip.findOne({ vehicle: vehicleId, status: TRIP_STATUSES.IN_PROGRESS });

const updateById = (id, update) => Trip.findByIdAndUpdate(id, update, { new: true, runValidators: true });

const findStaleInProgress = (cutoff) =>
  Trip.find({ status: TRIP_STATUSES.IN_PROGRESS, lastMovementAt: { $lt: cutoff } });

const list = (queryString, baseFilter = {}) =>
  paginateQuery(Trip, {
    baseFilter,
    queryString,
    searchableFields: [],
    sortDefault: '-startTime',
    populate: LIST_POPULATE,
  });

module.exports = { create, findById, findInProgress, updateById, findStaleInProgress, list };
