const GeofenceEvent = require('../models/geofenceEvent.model');
const { paginateQuery } = require('../utils/apiFeatures');

// Only used by list() - one geofence can cover many vehicles, so the
// crossing-history view needs to show which vehicle each row belongs to;
// findLatest stays unpopulated since it's only used internally for
// enter/exit state inference, not returned to any client.
const VEHICLE_POPULATE = { path: 'vehicle', select: 'registrationNumber make model' };

const create = (data) => GeofenceEvent.create(data);

/**
 * The most recent crossing for this (geofence, vehicle) pair — doubles as
 * both the crossing history and the implicit "is the vehicle currently
 * inside" state (last event type 'enter' with no later 'exit' means yes),
 * the same inference pattern Module 13 used for in-progress trips.
 */
const findLatest = (geofenceId, vehicleId) =>
  GeofenceEvent.findOne({ geofence: geofenceId, vehicle: vehicleId }).sort('-timestamp');

const list = (queryString, baseFilter = {}) =>
  paginateQuery(GeofenceEvent, {
    baseFilter,
    queryString,
    searchableFields: [],
    sortDefault: '-timestamp',
    populate: VEHICLE_POPULATE,
  });

module.exports = { create, findLatest, list };
