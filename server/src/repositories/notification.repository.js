const Notification = require('../models/notification.model');
const { paginateQuery } = require('../utils/apiFeatures');

// Notifications only stored a bare alert reference - the header bell (and any
// other notification list UI) needs the human-readable alert content, not
// just its id, to be useful.
const ALERT_POPULATE = { path: 'alert', select: 'title message severity type vehicle status createdAt' };

const create = (data) => Notification.create(data);

const findById = (id) => Notification.findById(id);

const updateById = (id, update) =>
  Notification.findByIdAndUpdate(id, update, { new: true, runValidators: true });

const list = (queryString, baseFilter = {}) =>
  paginateQuery(Notification, {
    baseFilter,
    queryString,
    searchableFields: [],
    sortDefault: '-createdAt',
    populate: ALERT_POPULATE,
  });

const countUnread = (userId) => Notification.countDocuments({ user: userId, readAt: null });

const markManyAsRead = (userId) =>
  Notification.updateMany({ user: userId, readAt: null }, { readAt: new Date() });

module.exports = { create, findById, updateById, list, countUnread, markManyAsRead };
