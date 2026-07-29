const mongoose = require('mongoose');
const Telemetry = require('../models/telemetry.model');
const { paginateQuery } = require('../utils/apiFeatures');

const create = (data) => Telemetry.create(data);

const insertMany = (docs) => Telemetry.insertMany(docs, { ordered: true });

const list = (queryString, baseFilter = {}) =>
  paginateQuery(Telemetry, {
    baseFilter,
    queryString,
    searchableFields: [],
    sortDefault: '-timestamp',
  });

const findLatestForVehicle = (vehicleId, baseFilter = {}) =>
  Telemetry.findOne({ vehicle: vehicleId, ...baseFilter }).sort('-timestamp');

const findLatestPerVehicle = (baseFilter = {}) =>
  Telemetry.aggregate([
    { $match: baseFilter },
    { $sort: { vehicle: 1, timestamp: -1 } },
    { $group: { _id: '$vehicle', doc: { $first: '$$ROOT' } } },
    { $replaceRoot: { newRoot: '$doc' } },
    { $sort: { timestamp: -1 } },
  ]);

/**
 * The immediately preceding reading with a fuelLevel for this vehicle,
 * strictly before the given timestamp — the comparison baseline fuel-event
 * detection needs. Anchored to the authoritative timestamp-sorted
 * collection, not batch-array order, so it stays correct for buffered/
 * out-of-order batches.
 */
const findPreviousFuelReading = (vehicleId, beforeTimestamp) =>
  Telemetry.findOne({
    vehicle: vehicleId,
    fuelLevel: { $ne: null },
    timestamp: { $lt: beforeTimestamp },
  }).sort('-timestamp');

const findFirstFuelReadingInRange = (vehicleId, range = {}) => {
  const match = { vehicle: vehicleId, fuelLevel: { $ne: null } };
  if (range.gte || range.lte) {
    match.timestamp = {};
    if (range.gte) match.timestamp.$gte = new Date(range.gte);
    if (range.lte) match.timestamp.$lte = new Date(range.lte);
  }
  return Telemetry.findOne(match).sort('timestamp');
};

const findLastFuelReadingInRange = (vehicleId, range = {}) => {
  const match = { vehicle: vehicleId, fuelLevel: { $ne: null } };
  if (range.gte || range.lte) {
    match.timestamp = {};
    if (range.gte) match.timestamp.$gte = new Date(range.gte);
    if (range.lte) match.timestamp.$lte = new Date(range.lte);
  }
  return Telemetry.findOne(match).sort('-timestamp');
};

/**
 * Distance travelled (from odometer delta) and peak speed within a time
 * window — the movement evidence Module 12's theft heuristic compares a
 * fuel drop against. Returns nulls for whichever signal has no data in the
 * window rather than assuming zero, so the caller can distinguish "known to
 * be stationary" from "no movement data available".
 */
const getMovementSummary = async (vehicleId, from, to) => {
  const [result] = await Telemetry.aggregate([
    {
      $match: {
        vehicle: new mongoose.Types.ObjectId(vehicleId),
        timestamp: { $gte: from, $lte: to },
      },
    },
    {
      $group: {
        _id: null,
        minOdometer: { $min: '$odometer' },
        maxOdometer: { $max: '$odometer' },
        maxSpeed: { $max: '$speed' },
      },
    },
  ]);

  if (!result) return { distanceKm: null, maxSpeed: null };

  const distanceKm =
    result.minOdometer !== null && result.minOdometer !== undefined &&
    result.maxOdometer !== null && result.maxOdometer !== undefined
      ? result.maxOdometer - result.minOdometer
      : null;

  return {
    distanceKm,
    maxSpeed: result.maxSpeed !== null && result.maxSpeed !== undefined ? result.maxSpeed : null,
  };
};

/**
 * Ordered location-bearing readings within a window — the breadcrumb trail
 * Module 13 sums via haversine as its trip-distance fallback when odometer
 * data isn't available at both ends of the trip.
 */
const findLocationsInWindow = (vehicleId, from, to) =>
  Telemetry.find({
    vehicle: vehicleId,
    location: { $ne: null },
    timestamp: { $gte: from, $lte: to },
  })
    .sort('timestamp')
    .select('location timestamp');

module.exports = {
  create,
  insertMany,
  list,
  findLatestForVehicle,
  findLatestPerVehicle,
  findPreviousFuelReading,
  findFirstFuelReadingInRange,
  findLastFuelReadingInRange,
  getMovementSummary,
  findLocationsInWindow,
};
