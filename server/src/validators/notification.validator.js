const Joi = require('joi');
const { objectId } = require('./common.validator');
const { NOTIFICATION_CHANNEL_VALUES, NOTIFICATION_STATUS_VALUES } = require('../constants/notification');

const list = {
  query: Joi.object({
    page: Joi.number().integer().min(1),
    limit: Joi.number().integer().min(1).max(100),
    sort: Joi.string().max(200),
    channel: Joi.string().valid(...NOTIFICATION_CHANNEL_VALUES),
    status: Joi.string().valid(...NOTIFICATION_STATUS_VALUES),
    read: Joi.boolean(),
  }),
};

const idParam = {
  params: Joi.object({ id: objectId().required() }),
};

module.exports = { list, idParam };
