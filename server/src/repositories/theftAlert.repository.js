const TheftAlert = require('../models/theftAlert.model');
const { paginateQuery } = require('../utils/apiFeatures');

const create = (data) => TheftAlert.create(data);

const findById = (id) => TheftAlert.findById(id);

const updateById = (id, update) => TheftAlert.findByIdAndUpdate(id, update, { new: true, runValidators: true });

const list = (queryString, baseFilter = {}) =>
  paginateQuery(TheftAlert, {
    baseFilter,
    queryString,
    searchableFields: [],
    sortDefault: '-detectedAt',
  });

module.exports = { create, findById, updateById, list };
