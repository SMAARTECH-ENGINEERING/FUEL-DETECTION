const Geofence = require('../models/geofence.model');
const { paginateQuery } = require('../utils/apiFeatures');
const { GEOFENCE_STATUSES, GEOFENCE_APPLIES_TO } = require('../constants/geofence');

const create = (data) => Geofence.create(data);

const findById = (id) => Geofence.findById(id);

const updateById = (id, update) => Geofence.findByIdAndUpdate(id, update, { new: true, runValidators: true });

const list = (queryString, baseFilter = {}) =>
  paginateQuery(Geofence, {
    baseFilter,
    queryString,
    searchableFields: ['name'],
    sortDefault: '-createdAt',
  });

/**
 * Every active geofence relevant to this vehicle — either fleet-wide, or
 * scoped to a list of vehicles that includes it. Deliberately a plain find,
 * not a spatial query — see utils/geo.js for why.
 */
const findActiveForVehicle = (companyId, vehicleId) =>
  Geofence.find({
    company: companyId,
    status: GEOFENCE_STATUSES.ACTIVE,
    $or: [{ appliesTo: GEOFENCE_APPLIES_TO.ALL_VEHICLES }, { appliesTo: GEOFENCE_APPLIES_TO.SPECIFIC_VEHICLES, vehicles: vehicleId }],
  });

module.exports = { create, findById, updateById, list, findActiveForVehicle };
