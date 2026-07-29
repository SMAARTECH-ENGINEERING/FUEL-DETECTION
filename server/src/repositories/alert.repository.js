const Alert = require('../models/alert.model');
const { paginateQuery } = require('../utils/apiFeatures');

const create = (data) => Alert.create(data);

const findById = (id) => Alert.findById(id).populate('sourceId');

const updateById = (id, update) => Alert.findByIdAndUpdate(id, update, { new: true, runValidators: true });

const list = (queryString, baseFilter = {}) =>
  paginateQuery(Alert, {
    baseFilter,
    queryString,
    searchableFields: ['title', 'message'],
    sortDefault: '-createdAt',
  });

const markManyAsRead = (filter, userId) =>
  Alert.updateMany(filter, { status: 'read', readBy: userId, readAt: new Date() });

module.exports = { create, findById, updateById, list, markManyAsRead };
