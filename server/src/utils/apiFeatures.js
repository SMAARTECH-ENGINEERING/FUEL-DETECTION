const RESERVED_QUERY_KEYS = ['page', 'limit', 'sort', 'fields', 'search'];

// Express's default query parser (qs) turns ?timestamp[gte]=X&timestamp[lte]=Y
// into queryString.timestamp = { gte: 'X', lte: 'Y' } automatically — this
// just maps that shape onto the equivalent Mongo range operators.
const RANGE_OPERATORS = { gte: '$gte', gt: '$gt', lte: '$lte', lt: '$lt' };

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Shared pagination + filtering + searching + sorting for list endpoints.
 * Every future module's "list" query should go through this instead of
 * hand-rolling its own page/limit/sort parsing.
 *
 * @param {import('mongoose').Model} Model
 * @param {object} options
 * @param {object} [options.baseFilter] - filters the caller must always apply (e.g. company scope)
 * @param {object} [options.queryString] - raw req.query
 * @param {string[]} [options.searchableFields] - fields matched by `search` (case-insensitive regex OR)
 * @param {string} [options.sortDefault]
 * @param {string|object} [options.populate]
 * @returns {Promise<{data: any[], meta: {page:number, limit:number, total:number, totalPages:number}}>}
 */
const paginateQuery = async (
  Model,
  { baseFilter = {}, queryString = {}, searchableFields = [], sortDefault = '-createdAt', populate } = {}
) => {
  const page = Math.max(parseInt(queryString.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(queryString.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  // Caller-supplied filters are applied first, then baseFilter is merged on
  // top so it always wins — a caller must never be able to widen scope
  // (e.g. a company-scoped list) by passing a query param of the same name.
  const filter = {};
  Object.keys(queryString).forEach((key) => {
    if (RESERVED_QUERY_KEYS.includes(key)) return;
    const value = queryString[key];
    if (value === undefined || value === '') return;

    if (isPlainObject(value)) {
      const rangeFilter = {};
      Object.keys(value).forEach((op) => {
        if (RANGE_OPERATORS[op] && value[op] !== undefined && value[op] !== '') {
          rangeFilter[RANGE_OPERATORS[op]] = value[op];
        }
      });
      if (Object.keys(rangeFilter).length > 0) filter[key] = rangeFilter;
    } else {
      filter[key] = value;
    }
  });
  Object.assign(filter, baseFilter);

  if (queryString.search && searchableFields.length > 0) {
    const regex = new RegExp(queryString.search, 'i');
    filter.$or = searchableFields.map((field) => ({ [field]: regex }));
  }

  const sort = queryString.sort ? queryString.sort.split(',').join(' ') : sortDefault;

  let mongooseQuery = Model.find(filter).sort(sort).skip(skip).limit(limit);
  if (populate) mongooseQuery = mongooseQuery.populate(populate);
  if (queryString.fields) mongooseQuery = mongooseQuery.select(queryString.fields.split(',').join(' '));

  const [data, total] = await Promise.all([mongooseQuery.exec(), Model.countDocuments(filter)]);

  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    },
  };
};

module.exports = { paginateQuery };
