const BillingHistory = require('../models/billingHistory.model');
const { paginateQuery } = require('../utils/apiFeatures');

const create = (data) => BillingHistory.create(data);

const list = (queryString, baseFilter = {}) =>
  paginateQuery(BillingHistory, {
    baseFilter,
    queryString,
    searchableFields: ['description'],
    sortDefault: '-billedAt',
  });

module.exports = { create, list };
