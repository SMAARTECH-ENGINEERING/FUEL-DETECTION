const mongoose = require('mongoose');
const FuelEvent = require('../models/fuelEvent.model');
const { paginateQuery } = require('../utils/apiFeatures');

const create = (data) => FuelEvent.create(data);

const list = (queryString, baseFilter = {}) =>
  paginateQuery(FuelEvent, {
    baseFilter,
    queryString,
    searchableFields: [],
    sortDefault: '-currentTimestamp',
  });

/**
 * Sums changePercent for a vehicle's events of a given type within an
 * optional { gte, lte } timestamp range — used by fuel.service's
 * consumption calculation to total refuels over a period.
 */
const sumChangePercentByType = async (vehicleId, type, range = {}) => {
  const match = {
    vehicle: new mongoose.Types.ObjectId(vehicleId),
    type,
  };

  if (range.gte || range.lte) {
    match.currentTimestamp = {};
    if (range.gte) match.currentTimestamp.$gte = new Date(range.gte);
    if (range.lte) match.currentTimestamp.$lte = new Date(range.lte);
  }

  const [result] = await FuelEvent.aggregate([
    { $match: match },
    { $group: { _id: null, total: { $sum: '$changePercent' } } },
  ]);

  return result ? result.total : 0;
};

module.exports = { create, list, sumChangePercentByType };
